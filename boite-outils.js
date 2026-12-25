// ==UserScript==
// @name         Fourmizzz - Boîte à outils
// @namespace    fourmizzz-boite-a-outils
// @version      1.49.0
// @author       Darkfourmis
// @description  Tous mes outils Fourmizzz en un seul script : prévisions, arrivées, chasse, armée, tableau de bord et horloge réglable pilotés depuis le menu Outils.
// @match        *://*.fourmizzz.fr/*
// @run-at       document-end
// @noframes
// @grant        none
// ==/UserScript==

/* ════════════════════════════════════════════════════════════════════════════
   FOURMIZZZ - BOÎTE À OUTILS  (v1.49.0)
   Pour demander une correction, il suffit de citer le NOM DU MODULE ci-dessous.
   Chaque module est indépendant (variables séparées) : une panne dans l'un
   n'empêche pas les autres de fonctionner (erreur visible dans la console).

   MODULE 1 · PREVISIONS         Famine / entrepôt plein dans l'en-tête, « disponible dans… »
                                 (Construction, Laboratoire), ouvrières à 100 % du terrain
                                 (Ressources), bandeau « Compte + » décalé.
                                 Réglage : DECALAGE_COMPTE_PLUS
   MODULE 2 · ARRIVEES           Lieu visé + heure d'arrivée des attaques, retour des chasses.
   MODULE 3 · BARRE-OUTILS       Barre de mise en forme (chat, messagerie) sans Compte+,
                                 bouton « Premier post » sur le forum.
   MODULE 4 · ANALYSEUR-CHASSE   Bouton « Analyser la chasse » dans la messagerie.
   MODULE ANALYSE-RC             Analyse des rapports de combat et bilan TdC (menu Alliance → Analyse).
   MODULE 5 · SUJETS-MEMBRES     Bouton épées : un sujet de forum par membre d'alliance.
   MODULE CHAINE-TDC             Création chaîne TdC : met à jour et publie le récapitulatif (menu Alliance).
   MODULE CONVOIS                Page Convois : tableau des livraisons du sujet Tnn du forum d'alliance (bouton Envoyer, joueur suivant) + suivi des demandes du sujet « Demande convois… ».
   MODULE AJUSTER-TABLEAU-MEMBRES Page Membres : le tableau tient dans la largeur du téléphone (toutes les colonnes gardées).
   MODULE LANCEUR-CHASSES        Page Ressources (s1) : calcul et envoi des chasses (repris d'Outiiil).
   MODULE SIMULATEUR             Menu Alliance → Simulateur : onglets Combat et Chasse (aucun envoi).
   MODULE 6 · REPLACER-ARMEE     Page Armée : bouton « Replacer l'armée » (antisonde, repris d'Outiiil).
                                 Réglages : champs Terrain / Dôme à côté du bouton (défauts DEFAUT_TERRAIN, DEFAUT_DOME)
   MODULE 7 · EXPORT-ARMEE     Page Armée : bouton « Exporter armée » autonome (lieux, Armes/Bouclier, troupes, stats).
   MODULE 8 · TRACEUR            Mouvements, vacances/bannis et suivi d'alliance (menu Communauté > Traceur).
   MODULE PROFILER               Habitudes d'un joueur et texte de guerre (onglet du Traceur, bouton sur le forum).
   MODULE TABLEAU-BORD           Ponte, construction, recherche, chasse, attaques, convois (boîte « Compte + ») + horloge réglable sous le bandeau.
   MODULE SCANNER                Scanner de style (Développement) : relevé des pages, résumé et charte « Outil SFNL ».
   MODULE REPLIER-COLONIES       Profil d'un joueur (Membre.php) : liste des colonies repliée derrière un bouton.
   MODULE 9 · PONTE              Sous le bandeau : décompte à moins de 48 h, puis « Pontes finies ».
                                 Heure de fin relevée à chaque passage sur la page de la Reine.
   MODULE 11 · MENU              Icône « Outils » dans le bandeau : activer/désactiver chaque module, version,
                                 forcer la mise à jour par le Loader.

   ANCIENS SCRIPTS à désactiver dans Tampermonkey (sinon doublons) :
   Prévisions de ressources, Arrivées & lieu des attaques, Barre d'outils chat & messagerie,
   Analyseur de chasse Fourmizzz, Sujets par membre d'alliance, Mon Traceur (API),
   Fourmizzz - Premier post, Boîte à outils - Chaîne TdC, Boîte à outils - Analyse (RC et Bilan TdC).
   ════════════════════════════════════════════════════════════════════════════ */

(function () {
"use strict";

// Modules que l'on peut activer / désactiver depuis le menu « Outils » (le menu lui-même reste toujours actif).
const MODULES = [
    {nom: "EXPORT-TDC", icone: "📊", titre: "Export des chasses", aide: "Envoie les chasses vers ta feuille", ou: "Sujet du forum d’alliance, à côté de « Répondre »"},
    {nom: "PREVISIONS", icone: "📈", titre: "Prévisions", aide: "Famine, entrepôt plein, date de disponibilité, conseil Armes / Bouclier", ou: "Automatique : en-tête, Construction, Laboratoire, Ressources"},
    {nom: "ARRIVEES", icone: "⚔️", titre: "Arrivées", aide: "Lieu et heure d’arrivée", ou: "Automatique, à côté des attaques et chasses en cours"},
    {nom: "BARRE-OUTILS", icone: "✏️", titre: "Mise en forme des messages", aide: "Barre de mise en forme et bouton « Premier post »", ou: "Chat, messagerie et forum d’alliance"},
    {nom: "ANALYSEUR-CHASSE", icone: "🔍", titre: "Analyseur de chasse", aide: "Bilan des rapports", ou: "Messagerie, bouton « Analyser la chasse »"},
    {nom: "ANALYSE-RC", icone: "⚖️", titre: "Analyse RC et bilan TdC", aide: "Rapports de combat, niveaux sous chaque RC et bilan des terrains de chasse", ou: "Menu Alliance → Analyse"},
    {nom: "SUJETS-MEMBRES", icone: "📋", titre: "Préparation de guerre", aide: "Un sujet par membre", ou: "Forum d’alliance, bouton aux épées"},
    {nom: "CHAINE-TDC", icone: "🔗", titre: "Création chaîne TdC", aide: "Met à jour et publie le récapitulatif de la chaîne", ou: "Menu Alliance → Chaîne TdC, sujet de la chaîne ouvert"},
    {nom: "CONVOIS", icone: "<svg viewBox='0 0 48 48' width='24' height='24' aria-hidden='true'><path d='M24 31C14 28 14 12 26 5C34 14 34 26 24 31Z' fill='#5aa33f' stroke='#2f6b24' stroke-width='1.2'/><path d='M25 29L26 8' stroke='#2f6b24' stroke-width='1.2' fill='none'/><ellipse cx='11' cy='37' rx='7' ry='5.5' fill='#2b2417'/><ellipse cx='23' cy='36' rx='4.5' ry='4' fill='#2b2417'/><circle cx='33' cy='35' r='4.5' fill='#2b2417'/><circle cx='34.6' cy='34' r='1.1' fill='#f3dba3'/><path d='M35 31L38 26M37 32L41 29' stroke='#2b2417' stroke-width='1.3' stroke-linecap='round' fill='none'/><path d='M20 39L17 43L15 46M23 40L23 46M26 39L30 43L32 46' stroke='#2b2417' stroke-width='1.6' stroke-linecap='round' stroke-linejoin='round' fill='none'/></svg>", titre: "Tour convois", aide: "Tableau des livraisons de la chaîne Tnn, bouton Envoyer et passage au joueur suivant", ou: "Fourmilière → Convois, sous le formulaire"},
    {nom: "REPLACER-ARMEE", icone: "🛡️", titre: "Replacer l'armée", aide: "Antisonde en un clic", ou: "Page Armée"},
    {nom: "EXPORT-ARMEE", icone: "📤", titre: "Exporter armée", aide: "Texte à copier", ou: "Page Armée, bouton « Exporter armée »"},
    {nom: "TRACEUR", icone: "🔎", titre: "Traceur", aide: "Mouvements, vacances, bannis, alliances", ou: "Menu Communauté → Traceur"},
    {nom: "PROFILER", icone: "🕵️", titre: "Profiler", aide: "Habitudes d’un joueur et texte de guerre", ou: "Menu Communauté → Traceur, onglet Profiler"},
    {nom: "TABLEAU-BORD", icone: "🗂️", titre: "Tableau de bord + horloge", aide: "Activités en cours et heure HH:MM:SS réglable (décalage, taille)", ou: "Boîte « Compte + » et sous le bandeau (horloge : entrée « Horloge » du menu Fourmilière)"},
    {nom: "PONTE", icone: "🥚", titre: "Pontes", aide: "Alerte de fin. Ponte selon une durée.", ou: "Sous le bandeau et page de la Reine"},
    {nom: "INSPECTEUR", icone: "🧰", titre: "Inspecteur de page", aide: "Copie les infos d’une page", ou: "En bas à gauche de l’écran"},
    {nom: "SCANNER", icone: "🎨", titre: "Scanner de style", aide: "Relève les styles des pages, résumé et charte graphique", ou: "Bouton 🎨 en bas à droite de l’écran"},
    {nom: "REPLIER-COLONIES", icone: "📦", titre: "Replier les colonies", aide: "Cache la liste des colonies derrière un bouton", ou: "Profil d’un joueur (page Membre)"},
    {nom: "AJUSTER-TABLEAU-MEMBRES", icone: "<svg viewBox='0 0 64 64' width='24' height='24' aria-hidden='true'><path d='M18 4H38L46 12V46H18Z' fill='#FFFDF5' stroke='#5A4326' stroke-width='3' stroke-linejoin='round'/><path d='M38 4V12H46' fill='#E7D6A2' stroke='#5A4326' stroke-width='3' stroke-linejoin='round'/><rect x='22' y='18' width='20' height='22' fill='#FFFDF5' stroke='#5A4326' stroke-width='2.4'/><rect x='22' y='18' width='20' height='7' fill='#5AA33F' stroke='#5A4326' stroke-width='2.4'/><path d='M22 32H42M32 18V40' fill='none' stroke='#5A4326' stroke-width='2.4'/><path d='M7 56H57M15 49L7 56L15 63M49 49L57 56L49 63' fill='none' stroke='#5A4326' stroke-width='3.6' stroke-linecap='round' stroke-linejoin='round'/></svg>", titre: "Ajuster tableau membre", aide: "Le tableau des membres tient dans la largeur du téléphone", ou: "Alliance → Membres (téléphone)"},
    {nom: "CHASSEURS", icone: "🎯", titre: "Chasseurs", aide: "File de chasse, stats armée, synchro/flood et multiflood", ou: "Menu Alliance → Chasseurs, Armée, Attaquer"},
    {nom: "LANCEUR-CHASSES", icone: "<svg viewBox='0 0 64 64' width='24' height='24' aria-hidden='true'><path d='M4 60L6 22L17 60Z' fill='#7CC04B'/><path d='M10 60L14 8L23 60Z' fill='#9BD05A'/><path d='M41 60L50 8L55 60Z' fill='#9BD05A'/><path d='M47 60L58 22L61 60Z' fill='#7CC04B'/><path d='M30 10Q26 3 19 3M34 10Q38 3 45 3' fill='none' stroke='#3B2A1E' stroke-width='3' stroke-linecap='round'/><path d='M28 22L17 15M28 27L14 30L9 36M29 31L18 42L14 50M36 22L47 15M36 27L50 30L55 36M35 31L46 42L50 50' fill='none' stroke='#3B2A1E' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'/><circle cx='32' cy='14' r='6' fill='#3B2A1E'/><ellipse cx='32' cy='26' rx='6' ry='7' fill='#3B2A1E'/><ellipse cx='32' cy='44' rx='8' ry='11' fill='#3B2A1E'/><path d='M13 60Q18 53 22 49Q25 54 26 60Z' fill='#3E9B3A'/><path d='M38 60Q42 53 47 49Q50 54 51 60Z' fill='#3E9B3A'/><path d='M28 60Q31 54 32 52Q34 55 36 60Z' fill='#2F7D32'/><rect x='3' y='58' width='58' height='4' rx='2' fill='#2F6B24'/></svg>", titre: "Lanceur de chasses", aide: "Calcule et envoie les chasses", ou: "Page Ressources"},
    {nom: "SIMULATEUR", icone: "🧮", titre: "Simulateur", aide: "Combat et chasse, sans rien envoyer", ou: "Menu Alliance → Simulateur"}
];
const CLE_MODULES = "fz_boite_modules";
function lireDesactives() {
    let d = null;
    try { d = JSON.parse(localStorage.getItem(CLE_MODULES)); } catch (e) {}
    if (!d || typeof d !== "object") d = {};
    if (!("INSPECTEUR" in d)) d["INSPECTEUR"] = true;
    if (!("SCANNER" in d)) d["SCANNER"] = true;
    return d;
}
// Partagé entre Traceur et Profiler.
const ESPIONNAGE = {};
// Copie dans le presse-papiers (API moderne, sinon solution de secours). Renvoie true si la copie a réussi.
async function fzCopier(texte) {
    try {
        if (navigator.clipboard && navigator.clipboard.writeText) {
            await navigator.clipboard.writeText(texte);
            return true;
        }
    } catch (e) { /* on tente la solution de secours */ }
    const ta = document.createElement('textarea');
    ta.value = texte;
    ta.setAttribute('readonly', '');
    ta.style.cssText = 'position:fixed;top:0;left:0;opacity:0;font-size:16px;pointer-events:none';
    document.body.appendChild(ta);
    ta.focus();
    ta.select();
    try { ta.setSelectionRange(0, texte.length); } catch (e) {}
    let ok = false;
    try { ok = document.execCommand('copy'); } catch (e) {}
    ta.remove();
    return ok;
}

// Caractéristiques des 14 unités, dans l'ordre du jeu (de la Jeune Soldate Naine à la Tueuse d'Élite).
const FZ_UNITES = Object.freeze({
    VIE:   Object.freeze([8, 10, 13, 16, 20, 30, 40, 10, 12, 27, 35, 50, 50, 55]),
    ATT:   Object.freeze([3, 5, 7, 10, 15, 1, 1, 30, 35, 24, 55, 80, 50, 55]),
    DEF:   Object.freeze([2, 4, 6, 9, 14, 25, 35, 15, 18, 23, 1, 1, 50, 55]),
    COUT:  Object.freeze([16, 20, 26, 30, 36, 70, 100, 30, 34, 44, 100, 150, 80, 90]),   // nourriture par unité
    TEMPS: Object.freeze([300, 450, 570, 740, 1000, 1410, 1410, 1440, 1520, 1450, 1860, 1860, 2740, 2740])    // temps de ponte de base, en secondes
});

// Niveaux des constructions (page Construction) et des recherches (Laboratoire), relus au plus toutes les 10 minutes
// et partagés entre les modules. Indices : construction[3] = Couveuse, [4] = Solarium ; recherche[0] = Technique de ponte,
// [1] = Bouclier, [2] = Armes, [6] = Vitesse d'attaque.
const FZ_NIVEAUX = {
    CLE: "fz_niveaux_jeu",
    async page(url) {
        const r = await fetch(location.origin + url, { credentials: "same-origin" });
        if (!r.ok) throw new Error("statut " + r.status);
        const doc = new DOMParser().parseFromString(await r.text(), "text/html");
        return Array.from(doc.querySelectorAll(".ligneAmelioration")).map((el) => {
            const m = el.querySelector(".niveau_amelioration")?.textContent.match(/(\d+)/);
            return m ? parseInt(m[1], 10) : 0;
        });
    },
    async lire(forcer = false) {
        if (!forcer) {
            try {
                const c = JSON.parse(localStorage.getItem(this.CLE) || "null");
                if (c && Date.now() - c.t < 600000 && Array.isArray(c.constr) && Array.isArray(c.rech)) return c;
            } catch (e) {}
        }
        const [constr, rech] = await Promise.all([this.page("/construction.php"), this.page("/laboratoire.php")]);
        const data = { t: Date.now(), constr, rech };
        // page de connexion ou illisible : on ne garde pas ce résultat en mémoire
        if (constr.length && rech.length) { try { localStorage.setItem(this.CLE, JSON.stringify(data)); } catch (e) {} }
        return data;
    },
    oublier() { try { localStorage.removeItem(this.CLE); } catch (e) {} }
};

// Fin des pontes : un seul relevé, utilisé par les modules PONTE et TABLEAU-BORD.
const FZ_PONTE = {
    pseudo(doc) { return ((doc || document).querySelector("#pseudo")?.textContent || "").trim(); },
    cle(pseudo) { return "fz_ponte_fin:" + pseudo; },
    lire(pseudo) { try { return Number(localStorage.getItem(this.cle(pseudo))) || 0; } catch (e) { return 0; } },
    ecrire(pseudo, v) { try { localStorage.setItem(this.cle(pseudo), String(v)); } catch (e) {} },
    // Plus long compte à rebours « reste(secondes, … ) » d'une page de la Reine (page courante ou récupérée en arrière-plan).
    secondesRestantes(doc) {
        let max = 0;
        for (const sc of doc.querySelectorAll("script")) {
            for (const m of sc.textContent.matchAll(/reste\((\d+)\s*,/g)) max = Math.max(max, Number(m[1]));
        }
        return max;
    },
    releverDepuis(doc, pseudo, maintenant = Date.now()) {
        if (!pseudo) return;
        const max = this.secondesRestantes(doc);
        if (max > 0) this.ecrire(pseudo, maintenant + max * 1000);
        else if (this.lire(pseudo) > maintenant) this.ecrire(pseudo, maintenant); // plus aucune ponte affichée
    }
};
function ecrireDesactives(d) { try { localStorage.setItem(CLE_MODULES, JSON.stringify(d)); } catch (e) {} }

// Lance un module en isolant ses erreurs (sauf s'il a été désactivé dans le menu « Outils »).
// Ponts entre modules : analyse de chasse <-> fenêtre Analyses <-> menu Outils
const FZ_ANALYSE = { chasse: null, ouvrir: null };

// Ajoute le presse-papiers à la suite du texte déjà saisi
async function fzColler(zone, bouton) {
  try {
    const texte = await navigator.clipboard.readText();
    if (!texte.trim()) throw new Error('vide');
    zone.value = zone.value.trim() ? zone.value.trimEnd() + '\n\n' + texte : texte;
    bouton.textContent = '📋 Coller';
  } catch {
    zone.focus();
    bouton.textContent = 'Appui long dans la zone';
  }
}

function lancer(nom, fonction) {
    if (MODULES.some((m) => m.nom === nom) && lireDesactives()[nom]) {
        console.info("[Fourmizzz - Boîte à outils] module " + nom + " désactivé (menu Outils)");
        return;
    }
    try { fonction(); }
    catch (e) { console.error("[Fourmizzz - Boîte à outils] module " + nom + " :", e); }
}

/* ════════════════════════════════════════════════════════════════════════════
   THÈME COMMUN DES FENÊTRES FLOTTANTES (style « Outils » v1.19 + responsive)
   Utilisé uniquement par les fenêtres et panneaux flottants par-dessus le jeu.
   ════════════════════════════════════════════════════════════════════════════ */
function fzCssFenetres(options = {}) {
    const shadow = Boolean(options && options.shadow);
    const scope = shadow ? ':host' : ':root';
    const hostExtra = shadow ? `
        :host { all: initial; }
        :host([hidden]) { display: none !important; }
        * { box-sizing: border-box; }
        [hidden] { display: none !important; }
    ` : '';
    return `
        ${hostExtra}
        ${scope} {
            --fz-fond: #dfc28a;
            --fz-titre: #d6a54b;
            --fz-carte: #d3ac65;
            --fz-succes: #69a849;
            --fz-echec: #d77959;
            --fz-neutre: #c9b083;
            --fz-bordure: #88602c;
            --fz-bordure-carte: #b89a5e;
            --fz-texte: #38240e;
            --fz-texte-secondaire: #725d34;
            --fz-alerte: #a32d46;
            --fz-saisie: #eddbaf;
            --fz-saisie-claire: #fff8e7;
            --fz-gradient-fond:
                radial-gradient(ellipse at top, #ead4a0, transparent 80%),
                linear-gradient(145deg, #dfc28a, #bc9455);
            --fz-gradient-titre:
                linear-gradient(180deg, #f4d58b, #d6a54b 48%, #b78330);
            --fz-gradient-carte:
                linear-gradient(150deg, #f3dba3, #d3ac65);
            --fz-gradient-bouton:
                linear-gradient(180deg, #f5d99b, #c99b4e);
            --fz-gradient-survol:
                linear-gradient(180deg, #ffe4ac, #dab064);
            --fz-gradient-succes:
                linear-gradient(180deg, #a5d17c, #69a849 48%, #488333);
            --fz-gradient-echec:
                linear-gradient(180deg, #edaa8b, #d77959 48%, #b9573d);
            --fz-gradient-neutre:
                linear-gradient(180deg, #e5d0a6, #c9b083, #ad9366);
            --fz-ombre-relief:
                inset 0 1px 2px #ffffff90,
                inset 0 -1px 3px #00000015,
                0 3px 5px #67491d50;
            --fz-ombre-panneau: 0 8px 26px rgba(0, 0, 0, .45);
            --fz-ombre-creuse: inset 0 1px 3px #67491d55;
            --fz-ombre-texte: 0 1px 0 #ffffff66;
            --fz-rayon-panneau: 16px;
            --fz-rayon-carte: 10px;
            --fz-rayon-bouton: 8px;
            --fz-espacement: 8px;
            --fz-padding: 10px;
            --fz-police: Arial, sans-serif;
            --fz-taille-ajustement: 1px;
            --fz-taille-11: calc(11px + var(--fz-taille-ajustement));
            --fz-taille-12: calc(12px + var(--fz-taille-ajustement));
            --fz-taille-13: calc(13px + var(--fz-taille-ajustement));
            --fz-taille-14: calc(14px + var(--fz-taille-ajustement));
            --fz-taille-15: calc(15px + var(--fz-taille-ajustement));
            --fz-taille-16: calc(16px + var(--fz-taille-ajustement));
            --fz-taille-18: calc(18px + var(--fz-taille-ajustement));
            --fz-taille-texte: var(--fz-taille-14);
        }
        .fz-fond {
            position: fixed;
            inset: 0;
            z-index: 2147483645;
            background: rgba(0, 0, 0, .38);
        }
        .fz-fond[hidden] { display: none !important; }
        .fz-panneau,
        .fz-panneau * { box-sizing: border-box; }
        .fz-panneau[hidden],
        .fz-panneau [hidden] { display: none !important; }
        .fz-panneau {
            position: fixed;
            top: 3vh;
            left: 0;
            right: 0;
            margin: 0 auto;
            width: 92vw;
            max-width: 920px;
            height: 92vh;
            max-height: 92vh;
            max-height: 92dvh;
            z-index: 2147483646;
            background: var(--fz-gradient-fond);
            color: var(--fz-texte);
            border: 2px solid var(--fz-bordure);
            border-radius: var(--fz-rayon-panneau);
            box-shadow: var(--fz-ombre-panneau);
            display: flex;
            flex-direction: column;
            overflow: hidden;
            font: var(--fz-taille-texte) var(--fz-police);
            text-align: left;
        }
        .fz-panneau.fz-panneau-auto {
            height: auto;
            max-height: 88vh;
            max-height: 88dvh;
        }
        .fz-entete {
            position: relative;
            display: flex;
            align-items: center;
            justify-content: center;
            flex-shrink: 0;
            padding: 10px 88px;
            min-height: 48px;
        }
        .fz-version {
            position: absolute;
            left: 10px;
            color: var(--fz-texte-secondaire);
            font-size: var(--fz-taille-11);
        }
        .fz-titre {
            background: var(--fz-gradient-titre);
            color: var(--fz-texte);
            box-shadow: var(--fz-ombre-relief);
            text-shadow: var(--fz-ombre-texte);
            border: 1px solid var(--fz-bordure);
            border-radius: 30px;
            padding: 7px 20px;
            min-width: 55%;
            max-width: 100%;
            font-size: var(--fz-taille-15);
            font-weight: 600;
            text-align: center;
            text-transform: uppercase;
            display: inline-flex;
            align-items: center;
            justify-content: center;
            gap: 8px;
            line-height: 1.2;
        }
        .fz-corps {
            flex: 1 1 auto;
            overflow-y: auto;
            overflow-x: hidden;
            overscroll-behavior: contain;
            min-height: 0;
            padding: var(--fz-padding);
        }
        .fz-actions {
            display: flex;
            flex-wrap: wrap;
            justify-content: center;
            gap: var(--fz-espacement);
            margin-bottom: 8px;
        }
        .fz-panneau button.fz-bouton,
        .fz-bouton {
            background: var(--fz-gradient-bouton);
            box-shadow: var(--fz-ombre-relief);
            text-shadow: var(--fz-ombre-texte);
            transition: box-shadow 0.15s, transform 0.15s, background 0.15s;
            color: var(--fz-texte);
            border: 1px solid var(--fz-bordure);
            border-radius: var(--fz-rayon-bouton);
            padding: 7px 12px;
            min-height: 32px;
            font: 600 var(--fz-taille-13) var(--fz-police);
            cursor: pointer;
            line-height: 1.2;
        }
        .fz-panneau button.fz-bouton:hover,
        .fz-bouton:hover { background: var(--fz-gradient-survol); }
        .fz-panneau button.fz-bouton:active,
        .fz-bouton:active { box-shadow: var(--fz-ombre-creuse); transform: translateY(1px); }
        .fz-panneau button.fz-bouton[disabled],
        .fz-bouton[disabled] { opacity: .6; cursor: default; }
        .fz-panneau button.fz-bouton.actif,
        .fz-bouton.actif,
        .fz-panneau button.fz-bouton.fz-bouton-primaire,
        .fz-bouton.fz-bouton-primaire {
            background: var(--fz-gradient-succes);
            color: #16220b;
            box-shadow: var(--fz-ombre-creuse);
        }
        .fz-fermer { position: absolute; right: 10px; }
        .fz-bloc {
            padding: 8px 10px;
            margin: 0 0 10px;
            border-radius: var(--fz-rayon-carte);
            background: var(--fz-carte);
            border-left: 4px solid var(--fz-succes);
            line-height: 1.5;
        }
        .fz-cartes {
            display: grid;
            grid-template-columns: repeat(auto-fit, minmax(100px, 1fr));
            gap: var(--fz-espacement);
            margin-bottom: 10px;
        }
        .fz-carte {
            display: flex;
            flex-direction: column;
            align-items: center;
            justify-content: center;
            gap: 4px;
            padding: 8px;
            min-width: 0;
            background: var(--fz-gradient-carte);
            border: 1px solid var(--fz-bordure-carte);
            box-shadow: var(--fz-ombre-relief);
            text-shadow: var(--fz-ombre-texte);
            border-radius: var(--fz-rayon-carte);
            text-align: center;
        }
        .fz-carte strong { font-size: var(--fz-taille-16); font-weight: 600; overflow-wrap: anywhere; max-width: 100%; }
        .fz-detail {
            margin: 7px 0;
            border-radius: var(--fz-rayon-carte);
            overflow: hidden;
            box-shadow: 0 2px 4px #5b431c33;
        }
        .fz-detail > summary {
            padding: 8px 12px;
            background: var(--fz-gradient-carte);
            border-radius: var(--fz-rayon-carte);
            box-shadow: inset 0 1px 2px #ffffff80;
            text-shadow: var(--fz-ombre-texte);
            cursor: pointer;
            overflow-wrap: anywhere;
        }
        .fz-detail[open] { box-shadow: inset 0 0 0 1px var(--fz-bordure); }
        .fz-succes,
        .fz-detail.fz-succes > summary { background: var(--fz-gradient-succes); color: #16220b; }
        .fz-echec,
        .fz-detail.fz-echec > summary { background: var(--fz-gradient-echec); color: #2b0d06; }
        .fz-neutre,
        .fz-detail.fz-neutre > summary { background: var(--fz-gradient-neutre); }
        .fz-panneau textarea.fz-saisie,
        .fz-saisie {
            width: 100%;
            min-height: 130px;
            resize: vertical;
            background: var(--fz-saisie);
            color: var(--fz-texte);
            border: 1px solid var(--fz-bordure);
            border-radius: var(--fz-rayon-carte);
            padding: 10px;
            font: var(--fz-taille-13) Consolas, monospace;
            box-shadow: var(--fz-ombre-creuse);
        }
        .fz-panneau input[type="text"],
        .fz-panneau input[type="number"],
        .fz-panneau input:not([type]),
        .fz-panneau select,
        .fz-champ,
        .fz-select {
            background: var(--fz-saisie);
            color: var(--fz-texte);
            border: 1px solid var(--fz-bordure);
            border-radius: var(--fz-rayon-bouton);
            padding: 6px 9px;
            font: inherit;
            box-shadow: var(--fz-ombre-creuse);
            max-width: 100%;
        }
        .fz-panneau table { width: 100%; border-collapse: collapse; margin: 10px 0; font-size: var(--fz-taille-12); }
        .fz-panneau th,
        .fz-panneau td { border-bottom: 1px solid var(--fz-bordure); padding: 6px; text-align: right; white-space: nowrap; }
        .fz-panneau th:first-child,
        .fz-panneau td:first-child { text-align: left; }
        .fz-panneau small,
        .fz-note { color: var(--fz-texte-secondaire); }
        .fz-note { margin: 8px 0; }
        .fz-alerte { color: var(--fz-alerte); font-weight: 600; }
        .fz-interieur { padding: 10px; background: rgba(255, 244, 217, .35); overflow-x: auto; }
        .fz-table-scroll { width: 100%; max-width: 100%; overflow-x: auto; -webkit-overflow-scrolling: touch; }
        .fz-popover {
            background: var(--fz-gradient-fond);
            color: var(--fz-texte);
            border: 2px solid var(--fz-bordure);
            border-radius: 12px;
            box-shadow: var(--fz-ombre-panneau);
            font: 12px/1.35 var(--fz-police);
            box-sizing: border-box;
        }
        .fz-popover-titre {
            background: var(--fz-gradient-titre);
            color: var(--fz-texte);
            border: 1px solid var(--fz-bordure);
            border-radius: 20px;
            padding: 3px 10px;
            margin-bottom: 6px;
            font-size: 11.5px;
            font-weight: 700;
            letter-spacing: 0.4px;
            display: flex;
            justify-content: space-between;
            align-items: center;
            gap: 10px;
            box-shadow: var(--fz-ombre-relief);
            text-shadow: var(--fz-ombre-texte);
        }
        @media (max-width: 650px) {
            .fz-panneau {
                top: 6px;
                width: calc(100vw - 12px);
                max-width: calc(100vw - 12px);
                height: calc(100vh - 12px);
                height: calc(100dvh - 12px);
                max-height: calc(100vh - 12px);
                max-height: calc(100dvh - 12px);
                border-radius: 14px;
            }
            .fz-panneau.fz-panneau-auto {
                height: auto;
                max-height: calc(100vh - 14px);
                max-height: calc(100dvh - 14px);
            }
            .fz-entete {
                padding: 8px 10px;
                gap: 8px;
                justify-content: space-between;
                min-height: 44px;
            }
            .fz-titre {
                position: static;
                flex: 1 1 auto;
                min-width: 0;
                width: auto;
                padding: 6px 10px;
                font-size: var(--fz-taille-13);
            }
            .fz-fermer {
                position: static;
                flex: none;
            }
            .fz-version { display: none; }
            .fz-corps { padding: 8px; }
            .fz-panneau button.fz-bouton,
            .fz-bouton {
                min-height: 36px;
                padding: 7px 11px;
                font-size: var(--fz-taille-13);
            }
            .fz-carte { padding: 6px 4px; font-size: var(--fz-taille-12); }
            .fz-carte strong { font-size: var(--fz-taille-14); }
        }
    `;
}
function fzInjecterThemeFenetres() {
    if (document.getElementById('fz-theme-fenetres-commun')) return;
    const style = document.createElement('style');
    style.id = 'fz-theme-fenetres-commun';
    style.textContent = fzCssFenetres({ shadow: false });
    (document.head || document.documentElement).appendChild(style);
}

/* ════════════════════════════════════════════════════════════════════════════
   BANDEAU — fermeture fiable des sous-menus (Fourmilière, Communauté, Alliance…)
   Le jeu gère l'ouverture/fermeture de ses menus ; nos entrées (Outils, Horloge, Traceur)
   bloquent le clic avant lui. On referme donc nous-mêmes : d'abord en simulant le clic
   de l'utilisateur sur l'onglet, puis, si le menu est toujours ouvert, en le masquant
   jusqu'au prochain clic dans le bandeau.
   ════════════════════════════════════════════════════════════════════════════ */
(function () {
    const EST_SOUS_MENU = /^menu[A-Z]/;
    const NOS_ENTREES = '#boutonBoiteOutils, #fz-horloge-menu, #entreeEspionnage, [data-fz-entree]';
    let synthetique = false, dernierOnglet = null;

    const dansSousMenu = (el) => { for (let n = el; n && n !== document.body; n = n.parentElement) if (EST_SOUS_MENU.test(n.id || '')) return true; return false; };
    const visible = (el) => { const r = el.getBoundingClientRect(), cs = getComputedStyle(el); return r.width > 0 && r.height > 0 && cs.display !== 'none' && cs.visibility !== 'hidden'; };
    const ouverts = () => [...document.querySelectorAll('ul[id^="menu"], div[id^="menu"]')].filter((m) => EST_SOUS_MENU.test(m.id) && visible(m));
    const cliquable = (a) => !!a && a.isConnected && /^(#|javascript:)/i.test(a.getAttribute('href') || '#');
    function cliquerSynth(a) { synthetique = true; try { a.click(); } finally { synthetique = false; } }

    function forcer(m) {
        m.dataset.fzMasque = '1';
        m.dataset.fzDisp = m.style.getPropertyValue('display');
        m.style.setProperty('display', 'none', 'important');
    }
    function liberer() {
        for (const m of document.querySelectorAll('[data-fz-masque]')) {
            if (m.style.getPropertyPriority('display') === 'important') {
                const avant = m.dataset.fzDisp;
                if (avant) m.style.setProperty('display', avant); else m.style.removeProperty('display');
            }
            delete m.dataset.fzMasque; delete m.dataset.fzDisp;
        }
    }
    function fermerSousMenus() {
        setTimeout(() => {
            if (!ouverts().length) return;
            if (cliquable(dernierOnglet)) cliquerSynth(dernierOnglet);
            setTimeout(() => { for (const m of ouverts()) forcer(m); }, 450);
        }, 60);
    }

    document.addEventListener('click', (e) => {
        if (synthetique) return;
        const t = e.target;
        if (!t || !t.closest) return;
        const dansBandeau = !!t.closest('#menu_horizontal'), dansSous = dansSousMenu(t);
        if ((dansBandeau || dansSous) && !t.closest(NOS_ENTREES)) {
            const avaitMasque = !!document.querySelector('[data-fz-masque]');
            liberer(); // le jeu traite ce clic lui-même
            if (dansBandeau && !dansSous) {
                const a = t.closest('a');
                if (a) {
                    dernierOnglet = a;
                    // Si on avait masqué le menu, le jeu le croit ouvert : son clic l'a refermé, on le rouvre.
                    if (avaitMasque && cliquable(a)) setTimeout(() => { if (!ouverts().length) cliquerSynth(a); }, 150);
                }
            }
            return;
        }
        fermerSousMenus(); // clic ailleurs, ou sur l'une de nos entrées
    }, true);
    // Menus au survol (souris) : on rend la main au jeu dès que le pointeur revient sur le bandeau.
    document.addEventListener('pointerover', (e) => {
        if (e.pointerType === 'mouse' && e.target.closest && e.target.closest('#menu_horizontal') && document.querySelector('[data-fz-masque]')) liberer();
    }, true);
})();

// Couleur d'une icône ajoutée au menu = couleur moyenne de l'icône du bouton voisin (repli : couleur du texte).
function fzCouleurSprite(modele, cible) {
    function appliquer(c) { if (c) cible.style.setProperty('background', c, 'important'); }
    function repli() { appliquer(getComputedStyle(modele).color); }
    try {
        const sp = modele.querySelector('span'), cs = getComputedStyle(sp || modele);
        const m = cs.backgroundImage.match(/url\(["']?(.+?)["']?\)/);
        if (!m) return repli();
        const img = new Image();
        img.onload = function () {
            try {
                let w = Math.max(1, Math.round(sp ? sp.offsetWidth : 0)), h = Math.max(1, Math.round(sp ? sp.offsetHeight : 0));
                const pos = cs.backgroundPosition.split(' ').map(parseFloat);
                let ox = isNaN(pos[0]) ? 0 : pos[0], oy = isNaN(pos[1]) ? 0 : pos[1];
                if (w < 4 || h < 4 || w > img.width || h > img.height) { w = img.width; h = img.height; ox = 0; oy = 0; }
                const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
                const cx = cv.getContext('2d'); cx.drawImage(img, ox, oy);
                const d = cx.getImageData(0, 0, w, h).data;
                let r = 0, g = 0, b = 0, n = 0;
                for (let i = 0; i < d.length; i += 4) if (d[i + 3] > 200) { r += d[i]; g += d[i + 1]; b += d[i + 2]; n++; }
                if (!n) return repli();
                appliquer('rgb(' + Math.round(r / n) + ',' + Math.round(g / n) + ',' + Math.round(b / n) + ')');
            } catch (e) { repli(); }
        };
        img.onerror = repli;
        img.src = m[1];
    } catch (e) { repli(); }
}

/* ════════════════════════════════════════════════════════════════════════════
   MODULE 1/10 · PREVISIONS — Prévisions de ressources
   ════════════════════════════════════════════════════════════════════════════ */
lancer('PREVISIONS', function () {
    "use strict";

    const MINUTE = 60000, HOUR = 3600000, DAY = 86400000;
    const HARVEST_INTERVAL = 30 * MINUTE;
    const HARVESTS_PER_DAY = 48;
    const HORIZON = 365 * DAY;
    const INCOME_MAX_AGE = 15 * MINUTE;

    const page = location.pathname.toLowerCase();
    const sur = (nom) => page.endsWith("/" + nom);

    /* ---------- Formats ---------- */
    const nombre = (v) => String(Math.round(v)).replace(/\B(?=(\d{3})+(?!\d))/g, " ");
    function entier(texte) {
        const t = texte == null ? "" : String(texte);
        const chiffres = t.replace(/\D/g, "");
        if (!chiffres) return 0;
        return /^\s*[-−]\s*\d/.test(t) ? -Number(chiffres) : Number(chiffres);
    }
    function formatDuree(ms) {
        const minutes = Math.ceil(ms / MINUTE);
        if (minutes < 60) return minutes + " min";
        if (minutes < 24 * 60) return Math.floor(minutes / 60) + " h " + String(minutes % 60).padStart(2, "0");
        const heures = Math.ceil(minutes / 60);
        if (heures > 30 * 24) return "plus de 30 j";
        return Math.floor(heures / 24) + " j " + (heures % 24) + " h";
    }
    const PARIS = new Intl.DateTimeFormat("en-GB", {timeZone: "Europe/Paris", year: "numeric", month: "numeric", day: "numeric", hour: "numeric", minute: "numeric", weekday: "short", hourCycle: "h23"});
    const JOURS = {Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6};
    const NOMS_JOURS = ["dim.", "lun.", "mar.", "mer.", "jeu.", "ven.", "sam."];
    function parties(date) {
        const p = Object.fromEntries(PARIS.formatToParts(date).map((x) => [x.type, x.value]));
        return {annee: +p.year, mois: +p.month, jour: +p.day, h: +p.hour, m: +p.minute, sem: JOURS[p.weekday] || 0};
    }
    const heure = (d) => { const p = parties(d); return p.h + " h " + String(p.m).padStart(2, "0"); };
    function joursEntre(a, b) {
        const minuit = (d) => { const p = parties(d); return Date.UTC(p.annee, p.mois - 1, p.jour); };
        return Math.round((minuit(b) - minuit(a)) / DAY);
    }
    function formatFin(fin, maintenant) {
        const j = joursEntre(maintenant, fin);
        if (j === 0) return "aujourd'hui " + heure(fin);
        if (j === 1) return "demain " + heure(fin);
        if (j > 1 && j < 7) return NOMS_JOURS[parties(fin).sem] + " " + heure(fin);
        const p = parties(fin);
        return String(p.jour).padStart(2, "0") + "/" + String(p.mois).padStart(2, "0") + " " + heure(fin);
    }
    const urgence = (reste) => (reste < 6 * HOUR ? "danger" : reste < 24 * HOUR ? "warning" : "");

    /* ---------- Lecture des pages du jeu ---------- */
    function lireStock(doc) {
        const lire = (id) => { const t = doc.querySelector("#data #" + id)?.textContent.trim(); return t ? Number(t) : NaN; };
        const s = {food: lire("nb_nourriture"), materials: lire("nb_materiaux"), workers: lire("nb_ouvrieres")};
        return Object.values(s).some(Number.isNaN) ? null : s;
    }
    function secondesRestantes(doc, id) {
        const re = new RegExp("reste\\((\\d+),\\s*\"" + id + "\"\\)");
        for (const sc of doc.querySelectorAll("script")) { const m = re.exec(sc.textContent); if (m) return Number(m[1]); }
        return null;
    }
    function variableScript(doc, nom) {
        const re = new RegExp("var\\s+" + nom + "\\s*=\\s*([\\d.]+)");
        for (const sc of doc.querySelectorAll("script")) { const m = re.exec(sc.textContent); if (m) return Number(m[1]); }
        return null;
    }
    function nombreSuivi(resume, etiquette) {
        for (const strong of resume.querySelectorAll("strong")) {
            let texte = "";
            for (let n = strong.nextSibling; n && n.nodeName !== "STRONG"; n = n.nextSibling) texte += n.textContent || "";
            if (texte.includes(etiquette)) return entier(strong.textContent);
        }
        return null;
    }
    function nombrePrecede(resume, etiquette) {
        for (const strong of resume.querySelectorAll("strong")) {
            if (strong.previousSibling?.textContent?.includes(etiquette)) return entier(strong.textContent);
        }
        return null;
    }
    function lireChasses(doc, maintenant) {
        const chasses = [];
        for (const c of doc.querySelectorAll('span[id^="chasse_"]')) {
            const gain = /conquérir\s+([\d\s\u00a0\u202f]+)\s*cm/.exec(c.parentElement?.textContent || "");
            const s = secondesRestantes(doc, c.id);
            if (gain && s !== null) chasses.push({retour: maintenant + s * 1000, gain: entier(gain[1])});
        }
        return chasses;
    }
    function lireRevenus(doc, maintenant) {
        const resume = doc.querySelector("#nbNourriture")?.closest("p");
        const nour = doc.querySelector("#RecolteNourriture"), mat = doc.querySelector("#RecolteMateriaux");
        const recolte = secondesRestantes(doc, "retour_ouvrieres");
        if (!resume || !nour || !mat || recolte === null) return null;
        const champi = variableScript(doc, "champi") ?? nombreSuivi(resume, "champignonnière");
        const armee = nombrePrecede(resume, "consomme");
        if (champi === null || armee === null) return null;
        const choix = doc.querySelector('input[name="choixOuvriere"]:checked')?.value;
        return {
            foodWorkers: entier(nour.defaultValue), materialWorkers: entier(mat.defaultValue),
            mushroomPerDay: champi, armyPerDay: armee,
            taxRate: (variableScript(doc, "pillage") ?? variableScript(doc, "pourcentagePillage") ?? 0) / 100,
            nextHarvestAt: maintenant + recolte * 1000,
            hunts: lireChasses(doc, maintenant),
            newWorkersGoTo: choix === "nourriture" ? "food" : choix === "materiaux" ? "materials" : "none",
            lu: maintenant
        };
    }
    function lireCouts(doc) {
        return [...doc.querySelectorAll(".ligneAmelioration")].flatMap((ligne) => {
            const nom = ligne.querySelector(".desciption_amelioration h2")?.textContent.trim();
            const cellule = ligne.querySelector(".cout_amelioration");
            if (!nom || !cellule) return [];
            const montant = (sel) => entier(cellule.querySelector(sel)?.textContent);
            return [{
                nom, cout: {food: montant(".nourriture"), materials: montant(".materiaux"), workers: montant(".ouvriere")},
                verrouille: !!ligne.querySelector(".verificationNonOK"),
                description: ligne.querySelector(".desciption_amelioration"), ligne
            }];
        });
    }
    function lireCapacites(doc) {
        const couts = lireCouts(doc);
        const cap = (nom) => {
            const ligne = couts.find((c) => c.nom === nom);
            const m = /Capacité actuelle\s*:\s*([\d\s\u00a0\u202f]+)/.exec(ligne?.description?.textContent || "");
            return m ? entier(m[1]) : null;
        };
        const food = cap("Entrepôt de Nourriture"), materials = cap("Entrepôt de Matériaux");
        return food === null || materials === null ? null : {food, materials};
    }

    /* ---------- Mémoire (par serveur et par joueur) ---------- */
    const pseudo = document.querySelector("#data #pseudo")?.textContent.trim() || "";
    const cle = (nom) => "fz_prev:" + location.host + ":" + pseudo + ":" + nom;
    const lireMemoire = (nom) => { try { return JSON.parse(localStorage.getItem(cle(nom))); } catch (e) { return null; } };
    const ecrireMemoire = (nom, v) => { try { localStorage.setItem(cle(nom), JSON.stringify(v)); } catch (e) {} };

    async function chargerDoc(url) {
        const r = await fetch(url, {credentials: "same-origin"});
        if (!r.ok) throw new Error("statut " + r.status);
        return new DOMParser().parseFromString(await r.text(), "text/html");
    }
    async function chargerRevenus(maintenant) {
        if (document.querySelector("#RecolteNourriture")) {
            const r = lireRevenus(document, maintenant);
            if (r) { ecrireMemoire("revenus", r); return r; }
        }
        const memo = lireMemoire("revenus");
        if (memo && maintenant - memo.lu < INCOME_MAX_AGE) return memo;
        try {
            const r = lireRevenus(await chargerDoc("/Ressources.php"), maintenant);
            if (r) { ecrireMemoire("revenus", r); return r; }
        } catch (e) {}
        return memo;
    }
    async function chargerCapacites(rafraichir) {
        if (sur("construction.php")) {
            const c = lireCapacites(document);
            if (c) { ecrireMemoire("capacites", c); return c; }
        }
        if (rafraichir) {
            try {
                const c = lireCapacites(await chargerDoc("/construction.php"));
                if (c) { ecrireMemoire("capacites", c); return c; }
            } catch (e) {}
        }
        return lireMemoire("capacites");
    }

    /* ---------- Moteur de prévision ---------- */
    function* segments(etat, t0) {
        const garde = 1 - etat.taxRate;
        const tauxNourriture = (etat.mushroomPerDay * garde - etat.armyPerDay) / DAY;
        const capN = etat.capacites?.food ?? Infinity, capM = etat.capacites?.materials ?? Infinity;
        const chasses = [...etat.hunts].sort((a, b) => a.retour - b.retour);
        let {food, materials, foodWorkers, materialWorkers} = etat;
        let oisives = Math.max(0, etat.workers - foodWorkers - materialWorkers);
        let t = t0;
        const horizon = t + HORIZON;
        let recolte = etat.nextHarvestAt;
        while (recolte < t) recolte += HARVEST_INTERVAL;
        const embaucher = (gain) => {
            const n = Math.min(gain, oisives);
            oisives -= n;
            if (etat.newWorkersGoTo === "food") foodWorkers += n;
            if (etat.newWorkersGoTo === "materials") materialWorkers += n;
        };
        while (chasses[0] && chasses[0].retour < t) embaucher(chasses.shift().gain);
        while (t < horizon) {
            const chasse = chasses[0];
            const fin = Math.min(recolte, chasse ? chasse.retour : Infinity);
            yield {debut: t, fin, food, materials, tauxNourriture, capN, capM};
            food = Math.min(capN, Math.max(0, food + tauxNourriture * (fin - t)));
            t = fin;
            if (chasse && chasse.retour === t) embaucher(chasses.shift().gain);
            if (recolte === t) {
                food = Math.min(capN, food + foodWorkers * garde);
                materials = Math.min(capM, materials + materialWorkers * garde);
                recolte += HARVEST_INTERVAL;
            }
        }
    }
    function quandPayer(etat, cout, t0) {
        if (cout.workers > etat.workers) return {type: "workers", manque: cout.workers - etat.workers};
        for (const r of ["food", "materials"]) {
            const cap = etat.capacites?.[r];
            if (cap !== undefined && cap !== null && cout[r] > cap) return {type: "warehouse", capacite: cap};
        }
        if (etat.food >= cout.food && etat.materials >= cout.materials) return {type: "now"};
        for (const s of segments(etat, t0)) {
            if (s.materials < cout.materials) continue;
            if (s.food >= cout.food) return {type: "at", at: s.debut};
            if (s.tauxNourriture > 0) {
                const atteint = s.debut + (cout.food - s.food) / s.tauxNourriture;
                if (atteint < s.fin) return {type: "at", at: atteint};
            }
        }
        return {type: "never"};
    }
    function perspectives(etat, t0) {
        const res = {famine: null, nourriturePleine: null, materiauxPleins: null};
        for (const s of segments(etat, t0)) {
            if (!res.famine && s.tauxNourriture < 0) {
                const vide = s.debut + s.food / -s.tauxNourriture;
                if (vide < s.fin) res.famine = vide;
            }
            if (!res.nourriturePleine && Number.isFinite(s.capN)) {
                if (s.food >= s.capN) res.nourriturePleine = s.debut;
                else if (s.tauxNourriture > 0) {
                    const plein = s.debut + (s.capN - s.food) / s.tauxNourriture;
                    if (plein < s.fin) res.nourriturePleine = plein;
                }
            }
            if (!res.materiauxPleins && s.materials >= s.capM) res.materiauxPleins = s.debut;
            if (res.famine && res.nourriturePleine && res.materiauxPleins) break;
        }
        return res;
    }
    function soldeJournalier(etat) {
        const garde = 1 - etat.taxRate;
        return {
            food: (etat.foodWorkers * HARVESTS_PER_DAY + etat.mushroomPerDay) * garde - etat.armyPerDay,
            materials: etat.materialWorkers * HARVESTS_PER_DAY * garde
        };
    }

    /* ---------- Affichage ---------- */
    const style = document.createElement("style");
    style.textContent = `
        .fz-prev-badge{font-size:11px;line-height:1.3;margin-top:2px;color:inherit;opacity:.95}
        .fz-prev-badge.warning{color:#c76b00;font-weight:bold}
        .fz-prev-badge.danger{color:#cc0000;font-weight:bold}
        .fz-prev-ligne{margin-top:4px;font-size:.9em;color:#7a3b00;font-weight:bold}
    `;
    document.head.appendChild(style);

    const signe = (v) => (v < 0 ? "−" : "+") + nombre(Math.abs(v));
    function badge(texte, titre, classe) {
        const d = document.createElement("div");
        d.className = "fz-prev-badge" + (classe ? " " + classe : "");
        d.textContent = texte;
        if (titre) d.title = titre;
        return d;
    }
    function dessinerEntete(etat, calcul, maintenant) {
        document.querySelectorAll(".fz-prev-badge").forEach((n) => n.remove());
        const alerte = (libelle, quand) => {
            const reste = Math.max(0, quand - maintenant);
            return badge(libelle + " " + formatDuree(reste), formatFin(new Date(quand), new Date(maintenant)), urgence(reste));
        };
        const detail = [
            "Nourriture par jour : " + signe(soldeJournalier(etat).food),
            "Récolte " + signe(etat.foodWorkers * HARVESTS_PER_DAY) + ", champignonnière " + signe(etat.mushroomPerDay) + ", armée " + signe(-etat.armyPerDay)
        ];
        if (!etat.capacites) detail.push("Capacité des entrepôts inconnue : ouvrez Construction pour être prévenu d'un entrepôt plein");
        for (const c of etat.hunts) if (c.retour > maintenant) detail.push("Chasse de retour " + formatFin(new Date(c.retour), new Date(maintenant)) + " : +" + nombre(c.gain) + " cm²");

        const celluleN = document.querySelector("#boiteInfo .jauge_nourriture")?.closest("td.tooltip_boite_info");
        if (celluleN) {
            const proche = (t) => t !== null && t - maintenant <= 30 * DAY;
            const b = proche(calcul.famine) ? alerte("Famine dans", calcul.famine)
                : proche(calcul.nourriturePleine) ? alerte("Entrepôt plein dans", calcul.nourriturePleine)
                : badge(signe(soldeJournalier(etat).food) + " / jour");
            b.title = detail.join("\n");
            celluleN.append(b);
        }
        const celluleM = document.querySelector("#boiteInfo .jauge_materiaux")?.closest("td.tooltip_boite_info");
        if (celluleM && calcul.materiauxPleins !== null && calcul.materiauxPleins - maintenant <= 30 * DAY) celluleM.append(alerte("Entrepôt plein dans", calcul.materiauxPleins));
    }
    function dessinerCouts(etat, calculs, maintenant) {
        document.querySelectorAll(".fz-prev-ligne").forEach((n) => n.remove());
        const NOMS = {food: "nourriture", materials: "matériaux"};
        for (const {cout, verrouille, description, ligne} of calculs) {
            if (verrouille || !description) continue;
            const a = ligne.__fzPrev;
            if (!a) continue;
            let texte = null;
            const horlogeJeu = !!ligne.querySelector('.cout_amelioration img[src$="horloge.png"]');
            if (a.type === "workers") texte = "Il manque " + nombre(a.manque) + " ouvrières";
            else if (a.type === "warehouse") texte = "Entrepôt trop petit (capacité " + nombre(a.capacite) + ")";
            else if (a.type === "never") texte = "Jamais au rythme actuel";
            else if (a.type === "at") {
                const reste = Math.max(0, a.at - maintenant);
                const quand = horlogeJeu ? formatFin(new Date(a.at), new Date(maintenant))
                    : "dans " + formatDuree(reste) + " (" + formatFin(new Date(a.at), new Date(maintenant)) + ")";
                const manque = ["food", "materials"].filter((r) => cout[r] > etat[r])
                    .map((r) => nombre(Math.ceil(cout[r] - etat[r])) + " " + NOMS[r]);
                texte = "⏳ Disponible " + quand + (manque.length ? " · manque " + manque.join(", ") : "");
            }
            if (!texte) continue;
            const d = document.createElement("div");
            d.className = "fz-prev-ligne";
            d.title = "Estimation d'après les récoltes, la champignonnière et l'armée";
            d.textContent = texte;
            description.append(d);
        }
    }

    /* ---------- Ressources : ouvrières sur 100 % du terrain ---------- */
    function ajusterOuvrieres(stock) {
        const nour = document.querySelector("#RecolteNourriture"), mat = document.querySelector("#RecolteMateriaux");
        if (!nour || !mat) return;
        const m = /travaillent sur\s*([\d\s\u00a0\u202f]+)\s*cm/i.exec(document.body.textContent);
        if (!m) return;
        const terrain = entier(m[1]);
        const cible = Math.max(0, Math.min(terrain, stock.workers) - entier(nour.value));
        if (!terrain || entier(mat.value) === cible) return;
        const remplir = () => {
            mat.value = String(cible);
            for (const type of ["focus", "keydown", "input", "keyup", "change", "blur"]) mat.dispatchEvent(new Event(type, {bubbles: true}));
            mat.value = String(cible);
        };
        remplir();
    }

    /* ---------- Bandeau « Compte + » : le descendre pour ne plus cacher l'en-tête ---------- */
    const DECALAGE_COMPTE_PLUS = 22;
    function decalerComptePlus() {
        if (!DECALAGE_COMPTE_PLUS) return;
        const boite = document.querySelector("#boiteInfo");
        if (!boite) return;
        const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
        for (let n = w.nextNode(); n; n = w.nextNode()) {
            if (!/^\s*Compte \+\s*$/.test(n.nodeValue)) continue;
            let el = n.parentElement;
            while (el.parentElement && el.parentElement !== document.body && !el.parentElement.contains(boite)) el = el.parentElement;
            if (el.contains(boite) || el.dataset.fzDecale) return;
            el.dataset.fzDecale = "1";
            const t = getComputedStyle(el).transform;
            el.style.transform = (t && t !== "none" ? t + " " : "") + "translateY(" + DECALAGE_COMPTE_PLUS + "px)";
            return;
        }
    }

    async function demarrer() {
        decalerComptePlus();
        const stock = lireStock(document);
        if (!stock) return;
        if (sur("ressources.php")) ajusterOuvrieres(stock);
        const lecture = Date.now();
        const revenus = await chargerRevenus(lecture);
        if (!revenus) return;
        const capacites = await chargerCapacites(sur("laboratoire.php"));
        const etat = {...revenus, ...stock, capacites};
        const calcul = perspectives(etat, lecture);

        const couts = (sur("construction.php") || sur("laboratoire.php")) ? lireCouts(document) : [];
        for (const c of couts) if (!c.verrouille) c.ligne.__fzPrev = quandPayer(etat, c.cout, lecture);

        const rafraichir = () => {
            decalerComptePlus();
            const maintenant = Date.now();
            dessinerEntete(etat, calcul, maintenant);
            if (couts.length) dessinerCouts(etat, couts, maintenant);
        };
        rafraichir();
        setInterval(rafraichir, 30000);
    }
    demarrer().catch(() => {});
}); // fin MODULE 1 · PREVISIONS

/* ════════════════════════════════════════════════════════════════════════════
   MODULE 2/10 · ARRIVEES — Arrivées & lieu des attaques
   ════════════════════════════════════════════════════════════════════════════ */
lancer('ARRIVEES', function () {
    "use strict";

    const PSEUDO = () => document.querySelector("#pseudo")?.textContent.trim() || "";
    const CLE = () => "fz_attaques_v2:" + PSEUDO();
    const MOIS = ["janv.", "févr.", "mars", "avr.", "mai", "juin", "juil.", "août", "sept.", "oct.", "nov.", "déc."];
    const EXPIRATION_ATTENTE = 6 * 3600 * 1000;
    const CONSERVATION_ABSENTES = 24 * 3600 * 1000;

    const p2 = (n) => String(n).padStart(2, "0");
    const norm = (s) => String(s || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/\s+/g, " ").trim().toLowerCase();
    const hhmm = (d) => p2(d.getHours()) + "h" + p2(d.getMinutes());
    const dateLongue = (d) => d.getDate() + " " + MOIS[d.getMonth()] + " à " + hhmm(d) + "m" + p2(d.getSeconds()) + "s";
    // Heure seule si c'est aujourd'hui, sinon avec la date.
    const court = (d) => (d.toDateString() === new Date().toDateString() ? "" : d.getDate() + "/" + p2(d.getMonth() + 1) + " ") + hhmm(d) + "m" + p2(d.getSeconds()) + "s";
    const heureRC = (d) => { const r = new Date(d.getTime() + 60000); r.setSeconds(0, 0); return r; };

    function lireEtat() {
        try {
            const e = JSON.parse(localStorage.getItem(CLE()));
            return {attente: Array.isArray(e?.attente) ? e.attente : [], ids: e?.ids && typeof e.ids === "object" ? e.ids : {}};
        } catch (e) { return {attente: [], ids: {}}; }
    }
    function ecrireEtat(etat) {
        try { localStorage.setItem(CLE(), JSON.stringify(etat)); } catch (e) {}
    }

    function libelleLieu(valeur, formulaire) {
        const champ = (formulaire || document).querySelector("[name='lieu'], #lieu");
        const select = champ && champ.tagName === "SELECT" ? champ : document.getElementById("lieu");
        const option = select && [...select.options].find((o) => o.value === String(valeur));
        if (option) return option.textContent.trim();
        return {"1": "Terrain de chasse", "2": "Fourmilière", "3": "Loge impériale"}[String(valeur)] || "Lieu " + valeur;
    }
    function enregistrerEnvoi(cible, valeurLieu, formulaire) {
        if (!cible || valeurLieu === null || valeurLieu === undefined || valeurLieu === "") return;
        const etat = lireEtat();
        const limite = Date.now() - EXPIRATION_ATTENTE;
        etat.attente = etat.attente.filter((r) => r.t > limite);
        etat.attente.push({cible: norm(cible), t: Date.now(), lieu: libelleLieu(valeurLieu, formulaire)});
        ecrireEtat(etat);
    }

    // Flood : un seul clic sur le bouton vaut pour toutes les attaques sur la cible.
    let dernierFlood = 0;
    function capterFlood(e) {
        const bouton = e.target?.closest?.("#fz_lanceFlood");
        if (!bouton || Date.now() - dernierFlood < 1000) return;
        const form = bouton.closest("form") || document.getElementById("formulaireChoixArmee") || document;
        const champLieu = form.querySelector("#lieu, [name='lieu']") || document.getElementById("lieu");
        const champCible = form.querySelector("input[name='pseudoCible'], #pseudoCible") || document.querySelector("input[name='pseudoCible'], #pseudoCible");
        let cible = champCible?.value.trim() || new URLSearchParams(location.search).get("Attaquer") || "";
        if (!cible) cible = /attaquer\s+(.+?)\s*!?\s*$/i.exec(document.querySelector("#centre h1, #centre h2")?.textContent || "")?.[1] || "";
        if (!cible || !champLieu || champLieu.value === "") return;
        dernierFlood = Date.now();
        const etat = lireEtat();
        etat.attente = etat.attente.filter((r) => r.t > Date.now() - EXPIRATION_ATTENTE && !(r.flood && r.cible === norm(cible)));
        etat.attente.push({cible: norm(cible), t: Date.now(), lieu: libelleLieu(champLieu.value, form), flood: true});
        ecrireEtat(etat);
    }
    document.addEventListener("pointerdown", capterFlood, true);
    document.addEventListener("click", capterFlood, true);

    const fetchOrigine = window.fetch;
    if (typeof fetchOrigine === "function") {
        window.fetch = function (entree, options) {
            const promesse = fetchOrigine.apply(this, arguments);
            try {
                const url = typeof entree === "string" ? entree : (entree && entree.url) || "";
                const corps = options && typeof options.body === "string" ? options.body : "";
                if (/ennemie\.php\?Attaquer=/i.test(url) && /(^|&)ChoixArmee=/.test(corps)) {
                    const p = new URLSearchParams(corps);
                    const cible = p.get("pseudoCible"), lieu = p.get("lieu");
                    promesse.then((r) => r.clone().text()).then((html) => {
                        if (html.includes("Vos troupes sont en marche")) enregistrerEnvoi(cible, lieu);
                    }).catch(() => {});
                }
            } catch (e) {}
            return promesse;
        };
    }
    document.addEventListener("submit", (e) => {
        const f = e.target;
        if (!f || !f.querySelector) return;
        const cible = f.querySelector("input[name='pseudoCible']");
        const lieu = f.querySelector("[name='lieu']");
        if (cible && lieu) enregistrerEnvoi(cible.value, lieu.value, f);
    }, true);

    function secondesTexte(texte) {
        const u = {j: 86400, h: 3600, m: 60, s: 1};
        let total = 0, m;
        const re = /(\d+)\s*(jours?|j|heures?|h|minutes?|min|secondes?|sec|s)\b/gi;
        while ((m = re.exec(texte))) total += Number(m[1]) * u[m[2][0].toLowerCase()];
        return total;
    }
    function trouverReste(elt) {
        const voisins = [];
        for (let n = elt.nextSibling, k = 0; n && k < 4; n = n.nextSibling, k++) voisins.push(n);
        const parent = elt.parentElement;
        if (parent) for (let n = parent.nextSibling, k = 0; n && k < 4; n = n.nextSibling, k++) voisins.push(n);
        for (const n of voisins) {
            const m = (n.textContent || "").match(/\(\s*(\d{1,9})\s*,/);
            if (m) return {reste: Number(m[1]), ancre: n};
        }
        const t = secondesTexte(elt.textContent);
        return t ? {reste: t, ancre: elt} : null;
    }
    function inserer(ancre, texte, titre) {
        const s = document.createElement("span");
        s.className = "fz-info-arrivee";
        s.style.cssText = "font-weight:normal;color:#7a3b00;font-size:10px;opacity:.85";
        s.textContent = texte;
        if (titre) s.title = titre;
        ancre.parentNode.insertBefore(s, ancre.nextSibling);
    }

    function elementPrecedent(span) {
        let n = span;
        for (let k = 0; n && k < 3 && n.id !== "centre"; k++, n = n.parentElement) {
            if (n.previousElementSibling && n.previousElementSibling.nodeName !== "BR") return n.previousElementSibling;
        }
        return null;
    }

    function traiterAttaques() {
        const spans = [...document.querySelectorAll("span[id^='attaque_']")].filter((s) => !s.dataset.fzInfo);
        if (!spans.length) return;
        const toutes = [...document.querySelectorAll("span[id^='attaque_']")].map((s) => s.id);
        const etat = lireEtat();
        const attaques = spans.map((span) => {
            const prev = elementPrecedent(span);
            const normale = !!(prev && (prev.matches("a") || prev.querySelector("a")));
            const cible = prev ? norm(prev.textContent.replace(/\s*\(.*$/s, "")) : "";
            return {span, id: span.id, normale, cible, lecture: trouverReste(span)};
        });

        const nouvelles = attaques.filter((a) => a.normale && a.cible && a.lecture && !etat.ids[a.id]);
        const parCible = new Map();
        nouvelles.forEach((a) => { if (!parCible.has(a.cible)) parCible.set(a.cible, []); parCible.get(a.cible).push(a); });
        for (const [cible, liste] of parCible) {
            liste.sort((a, b) => (Number(a.id.replace(/\D/g, "")) - Number(b.id.replace(/\D/g, ""))) || (a.lecture.reste - b.lecture.reste));
            const envois = etat.attente.filter((r) => r.cible === cible && !r.flood).sort((a, b) => a.t - b.t);
            const flood = etat.attente.find((r) => r.cible === cible && r.flood && (!r.fin || r.fin > Date.now()));
            const retenus = envois.slice(-liste.length);
            const decalage = liste.length - retenus.length;
            liste.forEach((a, j) => {
                const r = retenus[j - decalage];
                if (r) etat.ids[a.id] = {lieu: r.lieu, vu: Date.now()};
                else if (flood) {
                    etat.ids[a.id] = {lieu: flood.lieu, vu: Date.now()};
                    flood.fin = flood.fin || Date.now() + 60 * 1000;
                }
            });
            if (retenus.length) {
                const dernier = retenus[retenus.length - 1].t;
                etat.attente = etat.attente.filter((r) => r.flood || !(r.cible === cible && r.t <= dernier));
            }
        }
        for (const id of Object.keys(etat.ids)) {
            if (toutes.includes(id)) etat.ids[id].vu = Date.now();
            else if (Date.now() - (etat.ids[id].vu || 0) > CONSERVATION_ABSENTES) delete etat.ids[id];
        }
        ecrireEtat(etat);

        for (const a of attaques) {
            a.span.dataset.fzInfo = "1";
            if (!a.lecture) continue;
            const arrivee = new Date(Date.now() + a.lecture.reste * 1000);
            const lieu = etat.ids[a.id]?.lieu;
            inserer(a.lecture.ancre,
                " " + (lieu ? "[" + lieu + "] " : "") + court(arrivee) + " · RC " + hhmm(heureRC(arrivee)),
                lieu ? "Lieu enregistré à l'envoi" : "Lieu inconnu (attaque envoyée avant l'installation du script ou depuis un autre appareil)");
        }
    }

    function traiterChasses() {
        document.querySelectorAll("span[id^='chasse_']").forEach((span) => {
            if (span.dataset.fzInfo) return;
            span.dataset.fzInfo = "1";
            const lecture = trouverReste(span);
            if (!lecture) return;
            const retour = new Date(Date.now() + lecture.reste * 1000);
            inserer(lecture.ancre, " · retour " + court(retour) + " · RC " + hhmm(heureRC(retour)));
        });
    }

    function executer() {
        document.querySelectorAll(".fz-lieu-attaque").forEach((n) => n.remove());
        traiterAttaques();
        traiterChasses();
    }

    let minuteur = null;
    new MutationObserver(() => { clearTimeout(minuteur); minuteur = setTimeout(executer, 300); })
        .observe(document.body, {childList: true, subtree: true});
    executer();
}); // fin MODULE 2 · ARRIVEES

/* ════════════════════════════════════════════════════════════════════════════
   MODULE 3/10 · BARRE-OUTILS — Barre d'outils chat & messagerie
   ════════════════════════════════════════════════════════════════════════════ */
lancer('BARRE-OUTILS', function () {
    "use strict";

    const SELECTEUR_CHAMPS = "#message, #message_envoi, textarea[id^='champ_reponse_']";

    function compteDejaEquipe() {
        const plus = document.querySelector("#menuComptePlus a.boutonStatJoueur");
        return !!(plus && plus.textContent.trim() === "Stat");
    }
    const outiiilActif = () => !!document.querySelector("#o_msgB, [id^='o_colorMess'], #o_toolbarOutiiil");

    const ICONES = "images/BBCode/";
    const COULEUR_DEFAUT = "#cc0000";

    function inserer(champ, texte, curseurDans) {
        champ.focus();
        const debut = champ.selectionStart;
        let fait = false;
        try { fait = document.execCommand("insertText", false, texte); } catch (e) {}
        if (!fait) {
            champ.setRangeText(texte, debut, champ.selectionEnd, "end");
            champ.dispatchEvent(new Event("input", {bubbles: true}));
        }
        if (curseurDans !== undefined) champ.setSelectionRange(debut + curseurDans, debut + curseurDans);
    }
    function selection(champ) { return champ.value.slice(champ.selectionStart, champ.selectionEnd); }

    function envelopper(champ, ouvrante, fermante) {
        const sel = selection(champ);
        inserer(champ, ouvrante + sel + fermante, sel ? undefined : ouvrante.length);
    }
    function avecSaisie(champ, ouvrante, fermante, question) {
        let sel = selection(champ);
        if (!sel) {
            sel = (prompt(question) || "").trim();
            if (!sel) return;
        }
        inserer(champ, ouvrante + sel + fermante);
    }
    function lien(champ) {
        const sel = selection(champ);
        const url = (prompt("Adresse du lien :") || "").trim();
        if (!url) return;
        inserer(champ, "[url=" + url + "]" + (sel || url) + "[/url]");
    }
    function miseEnForme(champ, type) {
        switch (type) {
            case "gras": return envelopper(champ, "[b]", "[/b]");
            case "italic": return envelopper(champ, "[i]", "[/i]");
            case "souligne": return envelopper(champ, "[u]", "[/u]");
            case "img": return avecSaisie(champ, "[img]", "[/img]", "Adresse de l'image :");
            case "url": return lien(champ);
            case "player": return avecSaisie(champ, "[player]", "[/player]", "Pseudo du joueur :");
            case "ally": return avecSaisie(champ, "[ally]", "[/ally]", "Tag de l'alliance :");
            case "quote": return envelopper(champ, "[quote]", "[/quote]");
            case "center": return envelopper(champ, "[center]", "[/center]");
        }
    }

    /* ---- Bouton « Premier post », à droite de « Répondre » (forum d'alliance) ---- */
    const ID_PREMIER_POST = "fz-premier-post-fleche";
    const surAlliance = /\/alliance\.php$/i.test(location.pathname);
    const visible = (el) => el.getClientRects().length > 0;

    function remonterPremierPost() {
        const forum = document.getElementById("forum");
        if (!forum) return;
        const premier = [...forum.querySelectorAll("[id^='editTopic'], [id^='editMessage']")]
            .find((el) => visible(el) && el.textContent.trim());
        (premier || forum.querySelector(":scope > h2") || forum).scrollIntoView({behavior: "smooth", block: "start"});
    }
    function boutonPremierPost() {
        const b = document.createElement("div");
        b.id = ID_PREMIER_POST;
        b.className = "fz-premier";
        b.title = "Remonter au premier post";
        b.innerHTML = '<span class="fz-pp-pointe"><img src="images/bouton/nouveau_sujet_droite.png" alt="">'
            + '<svg width="14" height="24" viewBox="0 0 16 26" aria-hidden="true"><path d="M8 2L14 9.5H10.5V22.5H5.5V9.5H2Z" fill="#2563eb" stroke="#111" stroke-width="1.6" stroke-linejoin="round"/></svg></span>'
            + '<span class="fz-pp-texte">Premier post</span>'
            + '<img src="images/bouton/nouveau_sujet_droite.png" alt="">';
        b.addEventListener("click", (e) => { e.preventDefault(); e.stopPropagation(); remonterPremierPost(); });
        return b;
    }
    function placerPremierPost() {
        if (!surAlliance) return;
        const repondre = [...document.querySelectorAll("#forum div[onclick*='xajax_repondre']")].filter(visible).pop();
        const existant = document.getElementById(ID_PREMIER_POST);
        if (!repondre) { existant?.remove(); return; }
        if (existant && repondre.nextElementSibling === existant) return;
        existant?.remove();
        repondre.insertAdjacentElement("afterend", boutonPremierPost());
    }

    const style = document.createElement("style");
    style.textContent = `
        .fz-premier{display:inline-flex;align-items:center;height:23px;margin-left:105px;vertical-align:top;white-space:nowrap;cursor:pointer;user-select:none}
        .fz-premier:hover{filter:brightness(1.06)}
        .fz-premier img{display:block;height:23px;width:auto}
        .fz-premier .fz-pp-pointe{position:relative;display:inline-flex;height:23px}
        .fz-premier .fz-pp-pointe img{transform:scaleX(-1)}
        .fz-premier svg{position:absolute;left:65%;top:50%;transform:translate(-50%,-62%);overflow:visible;pointer-events:none}
        .fz-premier .fz-pp-texte{height:23px;line-height:23px;padding:0 2px 0 4px;background:url(images/bouton/nouveau_sujet_milieu.png) repeat-x center}
        .fz-barre{display:flex;flex-wrap:wrap;align-items:center;gap:4px;margin:3px 0;text-align:left}
        .fz-barre .fz-b{all:unset;box-sizing:border-box;cursor:pointer;min-width:24px;height:24px;padding:0 4px;display:inline-flex;align-items:center;justify-content:center;border-radius:8px;color:#000;font:700 14px Verdana,Tahoma,sans-serif}
        .fz-barre .fz-b:hover{background:rgba(0,0,0,.15)}
        .fz-barre .fz-b img{height:16px;vertical-align:middle}
        .fz-barre .fz-i{font-style:italic;font-family:Georgia,serif}
        .fz-barre .fz-u{text-decoration:underline}
        .fz-barre input[type=color]{width:26px;height:24px;padding:0;border:0;background:none;cursor:pointer}
    `;
    document.head.appendChild(style);

    function bouton(contenu, titre, action, classe) {
        const b = document.createElement("button");
        b.type = "button";
        b.className = "fz-b" + (classe ? " " + classe : "");
        b.title = titre;
        if (typeof contenu === "string") b.textContent = contenu;
        else b.appendChild(contenu);
        b.addEventListener("mousedown", (e) => e.preventDefault());
        b.addEventListener("click", (e) => { e.preventDefault(); e.stopPropagation(); action(); });
        return b;
    }
    function icone(fichier, hauteur) {
        const i = document.createElement("img");
        i.src = ICONES + fichier;
        if (hauteur) i.height = hauteur;
        return i;
    }

    const CLE_COULEUR = "fz_barre_couleur", CLE_AUTO = "fz_barre_auto";
    function chatAlliance() {
        const titre = document.querySelector(".titre");
        return !!titre && /alliance/i.test(titre.textContent);
    }
    function installerCouleurAuto(champ, couleurActive) {
        const colorier = () => {
            const c = couleurActive();
            const v = champ.value;
            if (!c || champ.dataset.fzSansCouleur || !v.trim() || /^\[color=/i.test(v.trim())) return;
            champ.value = "[color=" + c + "]" + v + "[/color]";
        };
        champ.addEventListener("keydown", (e) => { if (e.key === "Enter" && !e.shiftKey) colorier(); }, true);
        const formulaire = champ.form;
        if (formulaire) {
            formulaire.addEventListener("submit", colorier, true);
            formulaire.addEventListener("click", (e) => {
                if (e.target.closest("input[name='Envoyer'], input[type=submit], button[type=submit]")) colorier();
            }, true);
        }
    }

    function creerBarre(champ) {
        const barre = document.createElement("div");
        barre.className = "fz-barre";

        const couleur = document.createElement("input");
        couleur.type = "color";
        couleur.title = "Couleur du texte";
        try { couleur.value = localStorage.getItem(CLE_COULEUR) || COULEUR_DEFAUT; } catch (e) { couleur.value = COULEUR_DEFAUT; }

        const modeAuto = champ.id === "message" && chatAlliance();
        let auto = null;
        if (modeAuto) {
            auto = document.createElement("label");
            auto.title = "Colorier automatiquement chaque message envoyé";
            auto.style.cssText = "font:12px Verdana,Tahoma,sans-serif;color:#000;cursor:pointer;white-space:nowrap";
            const coche = document.createElement("input");
            coche.type = "checkbox";
            try { coche.checked = localStorage.getItem(CLE_AUTO) !== "0"; } catch (e) { coche.checked = true; }
            coche.addEventListener("change", () => { try { localStorage.setItem(CLE_AUTO, coche.checked ? "1" : "0"); } catch (e) {} });
            auto.append(coche, " auto");
            auto.coche = coche;
            installerCouleurAuto(champ, () => (auto.coche.checked ? couleur.value : null));
        }
        couleur.addEventListener("change", () => {
            try { localStorage.setItem(CLE_COULEUR, couleur.value); } catch (e) {}
            if (!(auto && auto.coche.checked)) envelopper(champ, "[color=" + couleur.value + "]", "[/color]");
        });

        barre.append(
            couleur,
            ...(auto ? [auto] : []),
            bouton("B", "Gras (Ctrl+B)", () => miseEnForme(champ, "gras")),
            bouton("I", "Italique (Ctrl+I)", () => miseEnForme(champ, "italic"), "fz-i"),
            bouton("U", "Souligné (Ctrl+U)", () => miseEnForme(champ, "souligne"), "fz-u"),
            bouton(icone("picture.png"), "Image", () => miseEnForme(champ, "img")),
            bouton(icone("link.png"), "Lien", () => miseEnForme(champ, "url")),
            bouton(icone("membre.gif", 15), "Pseudo", () => miseEnForme(champ, "player")),
            bouton(icone("groupe.gif", 15), "Alliance", () => miseEnForme(champ, "ally")),
            bouton("\u275D", "Citation", () => miseEnForme(champ, "quote")),
            bouton("\u2261", "Centrer", () => miseEnForme(champ, "center"))
        );
        return barre;
    }

    function raccourcis(champ) {
        champ.addEventListener("keydown", (e) => {
            if (!(e.ctrlKey || e.metaKey) || e.altKey || e.shiftKey) return;
            const type = {b: "gras", i: "italic", u: "souligne"}[e.key.toLowerCase()];
            if (!type) return;
            e.preventDefault();
            miseEnForme(champ, type);
        });
    }

    function equiper(champ) {
        if (champ.dataset.fzBarre) return;
        champ.dataset.fzBarre = "1";
        champ.parentNode.insertBefore(creerBarre(champ), champ);
        raccourcis(champ);
    }

    function balayer() {
        if (compteDejaEquipe() || outiiilActif()) return;
        document.querySelectorAll(SELECTEUR_CHAMPS).forEach(equiper);
    }

    function actualiser() { balayer(); placerPremierPost(); }

    // Une seule passe toutes les 200 ms au plus, même si la page change sans arrêt (horloge).
    let minuteur = null;
    new MutationObserver(() => { if (!minuteur) minuteur = setTimeout(() => { minuteur = null; actualiser(); }, 200); })
        .observe(document.body, {childList: true, subtree: true});
    actualiser();
}); // fin MODULE 3 · BARRE-OUTILS

/* ════════════════════════════════════════════════════════════════════════════
   MODULE 4/10 · ANALYSEUR-CHASSE — Analyseur de chasse
   ════════════════════════════════════════════════════════════════════════════ */
lancer('ANALYSEUR-CHASSE', function () {
'use strict';
if (window.top !== window.self) return;

const UNITS = ['Jeune Soldate Naine', 'Soldate Naine', 'Naine d’Élite', 'Jeune Soldate', 'Soldate', 'Concierge', 'Concierge d’Élite', 'Artilleuse', 'Artilleuse d’Élite', 'Soldate d’Élite', 'Tank', 'Tank d’Élite', 'Tueuse', 'Tueuse d’Élite'].map((nom, i) => [nom, FZ_UNITES.VIE[i], FZ_UNITES.ATT[i], FZ_UNITES.DEF[i], FZ_UNITES.TEMPS[i]]);

const key = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[’‘]/g, "'")
  .toLowerCase().trim().split(/\s+/).map(w => w.replace(/s$/, '')).join(' ');
const INDEX = new Map(UNITS.map((u, i) => [key(u[0]), i]));
const num = s => Number(s.replace(/\D/g, ''));
const sum = a => a.reduce((x, y) => x + y, 0);
const total = (army, col) => sum(army.map((n, i) => n * UNITS[i][col]));
function unit(name) {
  const i = INDEX.get(key(name));
  if (i === undefined) throw new Error('unité inconnue : ' + name.trim());
  return i;
}

const FOOD = /carcasses\D{0,100}?(\d(?:[\d\s.,'\-\u200d]*\d)?)/gi;
const foods = text => [...text.matchAll(FOOD)].map(m => num(m[1]));

function analyse(block) {
  const get = (re, label) => { const m = block.match(re); if (!m) throw new Error('ligne introuvable : ' + label); return m; };
  const start = UNITS.map(() => 0);
  for (const part of get(/Troupes en attaque\s*:\s*([^.]+)\./i, 'Troupes en attaque')[1].split(',')) {
    const m = part.trim().match(/^(\d[\d\s]*?)\s+(\D+)$/);
    if (!m) throw new Error('troupe illisible : ' + part);
    start[unit(m[2])] += num(m[1]);
  }
  const hit = get(/Vous infligez\s+([\d\s]+)\(\+([\d\s]+)\)\s*dégâts et tuez\s+([\d\s]+)ennemi/i, 'Vous infligez');
  const got = get(/inflige\s+([\d\s]+)\(\+([\d\s]+)\)\s*dégâts à vos fourmis et en tue\s+([\d\s]+)\./i, 'dégâts reçus');
  const killed = num(got[3]);
  let left = killed;
  const lost = start.map(n => { const d = Math.min(n, left); left -= d; return d; });
  if (left > 0) throw new Error('les pertes dépassent l’armée envoyée');
  const alive = start.map((n, i) => n - lost[i]);
  const end = alive.slice(), xp = [];
  for (const m of block.matchAll(/-\s*(\d[\d\s]*?)\s+([^\d.\-]+?)\s+(?:sont devenues|est devenue)\s+(?:des |une )?([^\d.\-\r\n]+?)(?=\s*(?:-|Vos |[\r\n]|$))/gi)) {
    const n = num(m[1]), from = unit(m[2]), to = unit(m[3]);
    end[from] -= n; end[to] += n; xp.push({n, from, to});
  }
  const cm = block.match(/conquis\s+([\d\s]+)cm/i), food = foods(block);
  const lostLife = total(lost, 1), damage = num(got[1]) + num(got[2]);
  return {
    start, lost, end, xp, killed, enemies: num(hit[3]),
    cm: cm ? num(cm[1]) : 0, food: sum(food), noFood: !food.length,
    weapons: num(hit[1]) ? Math.round(num(hit[2]) / num(hit[1]) * 10) : null,
    shield: lostLife ? Math.round((damage / lostLife - 1) * 10) : null, lostLife
  };
}

function analyseAll(text) {
  const blocks = text.split(/(?=Troupes en attaque\s*:)/i).filter(b => /^Troupes en attaque/i.test(b));
  const ok = [], errors = [];
  blocks.forEach((b, i) => { try { ok.push({id: i + 1, ...analyse(b)}); } catch (e) { errors.push(`Chasse ${i + 1} ignorée (${e.message})`); } });
  const announced = text.match(/en\s+([\d\s]+)expéditions?/i);
  return {ok, errors, allFood: foods(text), found: blocks.length, announced: announced ? num(announced[1]) : null};
}

const host = document.createElement('div');
document.body.append(host);
const root = host.attachShadow({mode: 'open'});
root.innerHTML = `<style>
${fzCssFenetres({ shadow: true })}
.app{display:none;text-align:left}
:host([hidden]){display:none!important}
.app.integre{position:static;transform:none;width:100%;max-width:none;height:auto;max-height:none;flex:1;min-height:0;margin:0;border:0;border-radius:0;box-shadow:none}
.app.integre>.fz-entete{display:none}
.cartes3{grid-template-columns:repeat(3,minmax(0,1fr))}
.cartes3 .fz-carte:last-child:nth-child(3n+1){grid-column:1/-1}
.cartes3 strong{overflow-wrap:anywhere;max-width:100%}
.interieur{padding:10px;background:rgba(255,244,217,.35);overflow-x:auto}
.bloc{padding:var(--fz-padding);border-radius:var(--fz-rayon-carte);background:var(--fz-carte);border-left:4px solid var(--fz-succes);margin:10px 0}
.wrap{overflow-x:auto;max-width:100%;-webkit-overflow-scrolling:touch}
#tdp{width:5.5em;background:var(--fz-saisie);color:var(--fz-texte);border:1px solid var(--fz-bordure);border-radius:var(--fz-rayon-bouton);padding:5px 8px;font:inherit;box-shadow:var(--fz-ombre-creuse)}
.center{text-align:center}
.pos,.neg{display:inline-block;padding:1px 6px;border-radius:6px;background:#fff4d9;font-weight:700}
.pos{color:#1e5c12}.neg{color:#9c0f20}
@media (max-width: 480px) {
  .cartes3{grid-template-columns:repeat(2,minmax(0,1fr))}
  .cartes3 .fz-carte:last-child:nth-child(3n+1){grid-column:auto}
  .cartes3 .fz-carte:last-child:nth-child(2n+1){grid-column:1/-1}
}
</style>
<div class="fz-fond" id="fz-chasse-fond" style="display:none"></div>
<section class="app fz-panneau fz-panneau-auto">
<div class="fz-entete"><strong class="fz-titre">Analyse de chasse</strong><button type="button" id="close" class="fz-bouton fz-fermer">Fermer</button></div>
<div class="fz-corps">
<div class="center"><p><label>Niveau TdP (Ponte + Couveuse + Solarium ; 0 = HB) <input id="tdp" type="number" min="0" value="0"></label></p>
<p><button type="button" id="levels" class="fz-bouton">Relire mes niveaux</button> <small id="status"></small></p></div>
<div id="input"><div class="fz-actions"><button type="button" id="coller" class="fz-bouton">📋 Coller</button><button type="button" id="go" class="fz-bouton">Analyser le texte</button></div>
<textarea id="text" class="fz-saisie" placeholder="Collez ici un ou plusieurs rapports de chasse…"></textarea></div>
<div id="out"></div>
<div id="after" class="fz-actions" hidden><button type="button" id="edit" class="fz-bouton">Modifier la saisie</button><button type="button" id="clear" class="fz-bouton">Nouvelle analyse</button></div>
</div></section>`;
const $ = id => root.getElementById(id);
const f = n => Math.round(n).toLocaleString('fr-FR');
const signed = n => (n > 0 ? '+' : '') + f(n);
const colored = n => n ? `<span class="${n > 0 ? 'pos' : 'neg'}">${signed(n)}</span>` : signed(n);
const card = (label, value) => `<div class="fz-carte"><span>${label}</span><strong>${value}</strong></div>`;
const table = rows => `<div class="wrap"><table>${rows.map((r, j) => `<tr>${r.map(c => j ? `<td>${c}</td>` : `<th>${c}</th>`).join('')}</tr>`).join('')}</table></div>`;
function time(s) {
  s = Math.round(s);
  return `${f(Math.floor(s / 86400))} j ${Math.floor(s % 86400 / 3600)} h ${Math.floor(s % 3600 / 60)} min`;
}
function summary(list, tdp, allFood = []) {
  const add = k => UNITS.map((_, i) => sum(list.map(r => r[k][i])));
  const start = add('start'), lost = add('lost'), end = add('end');
  const n = sum(start), dead = sum(lost);
  const bilan = [
    ['Fourmis envoyées', f(n)], ['Fourmis perdues', f(dead)],
    ['Ennemis tués', f(sum(list.map(r => r.enemies)))], ['Montées d’XP', f(sum(list.flatMap(r => r.xp.map(x => x.n))))],
    ['Terrain conquis (cm²)', f(sum(list.map(r => r.cm)))], ['Nourriture', allFood.length > list.filter(r => !r.noFood).length ? f(sum(allFood)) : list.every(r => r.noFood) ? 'Non trouvée dans le texte' : f(sum(list.map(r => r.food))) + (list.some(r => r.noFood) ? ' (partiel)' : '')],
    ['Temps de ponte perdu', time(total(lost, 4) * Math.pow(0.9, tdp))]];
  const rows = [['Évolution nette (HB)', 'Valeur']];
  for (const [label, col] of [['Vie', 1], ['Attaque', 2], ['Défense', 3]]) {
    const before = total(start, col), diff = total(end, col) - before;
    rows.push([label, colored(diff)]);
  }
  const units = [['Unité', 'Envoyées', 'Perdues', 'Après chasse', 'Évolution']];
  UNITS.forEach((u, i) => { if (start[i] || end[i]) units.push([u[0], f(start[i]), f(lost[i]), f(end[i]), signed(end[i] - start[i])]); });
  const cards = items => `<div class="fz-cartes cartes3">${items.map(x => card(...x)).join('')}</div>`;
  return cards(bilan) + table(rows) + table(units);
}
$('coller').onclick = () => fzColler($('text'), $('coller'));
$('go').onclick = () => {
  const {ok, errors, found, announced, allFood} = analyseAll($('text').value);
  const out = $('out');
  const done = ok.length > 0;
  $('input').hidden = done; $('after').hidden = !done;
  if (!ok.length) { out.innerHTML = '<p class="fz-alerte">Aucune chasse reconnue.</p><p id="err"></p>'; $('err').textContent = errors.join(' ; '); return; }
  const tdp = Math.max(0, Number($('tdp').value) || 0);
  const best = ok.reduce((a, b) => b.lostLife > a.lostLife ? b : a);
  out.innerHTML =
    (announced && announced !== found ? `<p class="fz-alerte center">Le titre annonce ${f(announced)} expéditions mais le texte en contient ${found} : bilan partiel.</p>` : '') +
    '<p class="fz-alerte" id="err"></p>' +
    `<div class="bloc"><b>${ok.length} chasse(s) analysée(s)</b><br>Niveaux estimés d’après les rapports : Armes <b>${best.weapons ?? 'inconnu'}</b>, Bouclier <b>${best.shield ?? 'inconnu'}</b></div>` +
    summary(ok, tdp, allFood) +
    ok.map(r => `<details class="fz-detail fz-succes"><summary><strong>Chasse ${r.id}</strong> : ${f(r.killed)} fourmis perdues, ${r.noFood ? 'nourriture non trouvée' : f(r.food) + ' de nourriture'}</summary><div class="interieur">${summary([r], tdp)}</div></details>`).join('');
  $('err').textContent = errors.join(' ; ');
};
function showInput() { $('input').hidden = false; $('after').hidden = true; }
$('edit').onclick = showInput;
$('clear').onclick = () => { $('text').value = ''; $('out').innerHTML = ''; showInput(); };
let reading = null;
function readTdp() {
  if (!reading) reading = (async () => {
    $('status').textContent = 'Lecture des niveaux…';
    try {
      const n = await FZ_NIVEAUX.lire(true);
      const [ponte, couveuse, solarium] = [n.rech[0], n.constr[3], n.constr[4]];
      if (![ponte, couveuse, solarium].every(Number.isFinite)) throw new Error('niveaux illisibles');
      const tdp = ponte + couveuse + solarium;
      $('tdp').value = tdp;
      $('status').textContent = `Ponte ${ponte} + Couveuse ${couveuse} + Solarium ${solarium} = ${tdp}`;
      if ($('out').innerHTML) $('go').click();
    } catch (e) {
      $('status').textContent = 'Lecture impossible : vérifie que tu es connecté, ou saisis le total à la main.';
    } finally { reading = null; }
  })();
}
$('levels').onclick = readTdp;
let loaded = false;
const panel = root.querySelector('.app');
const chasseFond = $('fz-chasse-fond');
function montrer() {
  host.hidden = false;
  panel.style.display = 'flex';
  if (!loaded) { loaded = true; readTdp(); }
}
function openPanel() {
  // Si la fenêtre Analyses existe, l'analyse de chasse s'ouvre dans son onglet
  if (FZ_ANALYSE.ouvrir && panel.classList.contains('integre')) { FZ_ANALYSE.ouvrir('chasse'); return; }
  chasseFond.style.display = 'block';
  montrer();
}
FZ_ANALYSE.chasse = { host, panel, montrer, ouvrir: openPanel };
function closePanel() {
  panel.style.display = 'none';
  chasseFond.style.display = 'none';
}
$('close').onclick = closePanel;
chasseFond.onclick = closePanel;

function boxOf(row) {
  for (let el = row.nextElementSibling; el && !el.querySelector('.td_objet'); el = el.nextElementSibling) {
    const box = el.matches('.contenu_conversation') ? el : el.querySelector('.contenu_conversation');
    if (box) return box;
  }
  return null;
}
const countOf = box => box ? box.querySelectorAll('.message').length : 0;
function textOf(el) {
  const copy = el.cloneNode(true);
  copy.querySelectorAll('script, style, textarea').forEach(x => x.remove());
  copy.querySelectorAll('br').forEach(x => x.replaceWith('\n'));
  copy.querySelectorAll('tr, div, p, li').forEach(x => x.append('\n'));
  return copy.textContent;
}
const sleep = ms => new Promise(done => setTimeout(done, ms));
async function waitFor(test, ms = 8000) {
  for (let t = 0; t < ms; t += 200) { if (test()) return true; await sleep(200); }
  return false;
}
function previousLink(box) {
  return [...box.querySelectorAll('*')].reverse()
    .find(x => /^\s*voir les messages pr[ée]c[ée]dents\s*$/i.test(x.textContent) && !x.closest('[style*="display: none"]'));
}
let busy = false;
async function analyseRow(cell) {
  if (busy) return;
  busy = true;
  try {
    openPanel();
    showInput();
    $('text').value = '';
    $('out').innerHTML = '<p>Ouverture du message…</p>';
    const row = cell.closest('tr') || cell.parentElement;
    if (!countOf(boxOf(row))) (cell.querySelector('a, [onclick]') || cell).click();
    if (!await waitFor(() => countOf(boxOf(row)))) {
      $('out').innerHTML = '<p class="fz-alerte">Le message ne s’est pas chargé. Ouvre-le à la main, puis reclique sur le bouton.</p>';
      return;
    }
    await sleep(500);
    for (let i = 0; i < 40; i++) {
      const box = boxOf(row), link = box && previousLink(box), before = countOf(box);
      if (!link) break;
      $('out').innerHTML = `<p>Chargement des chasses… (${before})</p>`;
      link.click();
      if (!await waitFor(() => countOf(boxOf(row)) > before, 5000)) break;
      await sleep(500);
    }
    const title = cell.cloneNode(true);
    title.querySelectorAll('.chasse-btn').forEach(x => x.remove());
    $('text').value = title.textContent.trim() + '\n' + textOf(boxOf(row));
    $('go').click();
  } finally { busy = false; }
}
function addButtons() {
  for (const cell of document.querySelectorAll('.td_objet')) {
    if (cell.querySelector('.chasse-btn') || !/chasseuses ont conquis/i.test(cell.textContent)) continue;
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'chasse-btn';
    button.textContent = '👁️';
    button.title = 'Analyser la chasse';
    button.setAttribute('aria-label', 'Analyser la chasse');
    button.style.cssText = 'margin-left:8px;padding:1px 8px;font-size:16px;line-height:1.3;background:#EFE3B8;color:#000;border:1px solid #8a784a;border-radius:8px;cursor:pointer';
    button.addEventListener('click', e => { e.preventDefault(); e.stopPropagation(); analyseRow(cell); });
    cell.append(button);
  }
}
new MutationObserver(addButtons).observe(document.body, {childList: true, subtree: true});
addButtons();
}); // fin MODULE 4 · ANALYSEUR-CHASSE

/* ════════════════════════════════════════════════════════════════════════════
   MODULE 5/10 · SUJETS-MEMBRES — Sujets par membre d'alliance
   ════════════════════════════════════════════════════════════════════════════ */
lancer('SUJETS-MEMBRES', function () {
  'use strict';

  const getJt = () => {
    const a = document.querySelector('a[href*="jt="]');
    const m = a && a.href.match(/[?&]jt=([^&#]+)/);
    return m ? m[1] : '';
  };
  const ALLIANCE_URL = (tag) => {
    const jt = getJt();
    return `/classementAlliance.php?alliance=${encodeURIComponent(tag)}` + (jt ? `&jt=${jt}` : '');
  };

  const TITLE_TEMPLATE = (pseudo) => `${pseudo} (OSD: / OSL: )`;
  const BODY_TEMPLATE = (pseudo) =>
    `[player]${pseudo}[/player]\nOSD :\nOSL :\nTDP :\nArmes :\nBouclier :\nVA :\nVC :\nArmée :`;

  const DELAY_MS = 300;
  const SECTION_TITLE_SELECTOR = 'h1, h2, .titre_forum, .forum_titre';
  const SUBMIT_RE = /envoyer|poster|valider|créer|creer|publier|ajouter|enregistrer|^ok$/i;
  const CANCEL_RE = /annuler|fermer|retour/i;

  const swordSvg = (mirror, color) => {
    const X = (v) => (mirror ? 32 - v : v);
    const ln = (a, b, c, d, w, s) =>
      `<line x1="${X(a)}" y1="${b}" x2="${X(c)}" y2="${d}" stroke="${s}" stroke-width="${w}" stroke-linecap="round"/>`;
    const ci = (a, b, r, f) => `<circle cx="${X(a)}" cy="${b}" r="${r}" fill="${f}"/>`;
    return (
      ln(5, 5, 17, 17, 7.5, '#000') + ln(15.5, 22.5, 22.5, 15.5, 4.6, '#000') +
      ln(20, 20, 25, 25, 5, '#000') + ci(26.5, 26.5, 3.6, '#000') +
      ln(5, 5, 17, 17, 4.5, color) + ln(15.5, 22.5, 22.5, 15.5, 2.2, '#f0c64b') +
      ln(20, 20, 25, 25, 2.6, '#4a4a4a') + ci(26.5, 26.5, 2.2, '#f0c64b')
    );
  };
  const ICON_HTML =
    '<svg width="18" height="18" viewBox="0 0 32 32" style="display:block">' +
    swordSvg(false, '#e8262f') + swordSvg(true, '#5594fa') + '</svg>';

  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const isVisible = (e) => !!(e && (e.offsetParent !== null || (e.getClientRects && e.getClientRects().length)));

  async function waitFor(fn, timeout = 8000, step = 40) {
    const t0 = Date.now();
    while (Date.now() - t0 < timeout) {
      const v = fn();
      if (v) return v;
      await sleep(step);
    }
    return null;
  }

  function getSectionName() {
    let raw = '';
    const el = document.querySelector(SECTION_TITLE_SELECTOR);
    if (el) raw = el.textContent.trim();
    if (!raw) {
      const bold = [...document.querySelectorAll('td, div')]
        .find((n) => n.children.length === 0 && /^[\w\-\[\] ]{2,40}$/.test(n.textContent.trim()));
      if (bold) raw = bold.textContent.trim();
    }
    const guess = raw.split(/\s+/)[0] || '';
    return (prompt("Nom de l'alliance (tag) :", guess) || '').trim();
  }

  function getExistingTitles() {
    return [...document.querySelectorAll('a')]
      .map((a) => a.textContent.trim().toLowerCase())
      .filter(Boolean);
  }

  async function getMembers(tag) {
    const res = await fetch(ALLIANCE_URL(tag), { credentials: 'include' });
    const html = await res.text();
    const doc = new DOMParser().parseFromString(html, 'text/html');
    const names = new Set();
    doc.querySelectorAll('a[href*="Pseudo="]').forEach((a) => {
      const m = a.href.match(/Pseudo=([^&]+)/i);
      const name = m ? decodeURIComponent(m[1]) : a.textContent.trim();
      if (name) names.add(name);
    });
    return [...names];
  }

  function findNewTopicBtn() {
    return document.querySelector('[onclick*="xajax_NouveauSujet"]');
  }

  function setValue(el, value) {
    el.focus();
    el.value = value;
    el.dispatchEvent(new Event('input', { bubbles: true }));
    el.dispatchEvent(new Event('change', { bubbles: true }));
  }

  function findSubmit(startEl) {
    let node = startEl;
    for (let i = 0; i < 6 && node; i++, node = node.parentElement) {
      const cands = [...node.querySelectorAll('input[type="submit"], input[type="button"], button, a, div[onclick], span[onclick], img[onclick]')]
        .filter(isVisible);
      const hit = cands.find((c) => {
        const txt = (c.value || c.textContent || c.alt || c.title || '').trim();
        return SUBMIT_RE.test(txt) && !CANCEL_RE.test(txt);
      });
      if (hit) return hit;
    }
    return null;
  }

  function findTitleInput(textarea) {
    let node = textarea;
    for (let i = 0; i < 6 && node; i++, node = node.parentElement) {
      const inputs = [...node.querySelectorAll('input[type="text"], input:not([type])')].filter(isVisible);
      if (inputs.length) return { input: inputs[0], container: node };
    }
    return null;
  }

  async function createTopic(pseudo) {
    const before = new Set([...document.querySelectorAll('textarea')]);

    const openBtn = await waitFor(findNewTopicBtn, 5000);
    if (!openBtn) throw new Error('Bouton "Nouveau sujet" introuvable');
    openBtn.click();

    const textarea = await waitFor(
      () => [...document.querySelectorAll('textarea')].find((t) => !before.has(t) && isVisible(t)),
      8000
    );
    if (!textarea) throw new Error('Le formulaire de nouveau sujet ne s\'est pas ouvert');

    const found = findTitleInput(textarea);
    if (!found) throw Object.assign(new Error('Champ titre introuvable'), { html: textarea.parentElement.parentElement.outerHTML });

    setValue(found.input, TITLE_TEMPLATE(pseudo));
    setValue(textarea, BODY_TEMPLATE(pseudo));

    const submit = findSubmit(textarea);
    if (!submit) throw Object.assign(new Error('Bouton d\'envoi introuvable'), { html: found.container.outerHTML });
    submit.click();

    const done = await waitFor(() => !document.contains(textarea) || !isVisible(textarea), 10000);
    if (!done) throw Object.assign(new Error('Le formulaire est resté ouvert après l\'envoi'), { html: found.container.outerHTML });
  }

  async function run(btn) {
    if (btn.dataset.busy) return;
    const tag = getSectionName();
    if (!tag) return;

    if (!findNewTopicBtn()) return alert('Bouton "Nouveau sujet" introuvable sur cette page.');

    const reset = () => { delete btn.dataset.busy; btn.innerHTML = ICON_HTML; };
    btn.dataset.busy = '1';
    let members;
    try {
      members = await getMembers(tag);
    } catch (e) {
      reset();
      return alert('Erreur de lecture des membres : ' + e.message);
    }
    if (!members.length) {
      reset();
      return alert(`Aucun membre trouvé pour "${tag}". Vérifiez ALLIANCE_URL dans le script.`);
    }

    const existing = getExistingTitles();
    const todo = members.filter((m) => !existing.some((t) => t.startsWith(m.toLowerCase())));

    if (!confirm(
      `${members.length} membres trouvés pour "${tag}".\n` +
      `${todo.length} sujets à créer :\n\n${todo.join(', ')}\n\nContinuer ?`
    )) return reset();

    let ok = 0;
    for (const [i, pseudo] of todo.entries()) {
      btn.textContent = `${i + 1}/${todo.length}`;
      try {
        await createTopic(pseudo);
        ok++;
      } catch (e) {
        console.error('[Fourmizzz sujets]', pseudo, e, e.html || '');
        reset();
        return alert(
          `Arrêt sur "${pseudo}" (${ok} sujets créés) :\n${e.message}` +
          (e.html ? '\n\nEnvoyez ceci à Claude :\n' + e.html.slice(0, 1500) : '')
        );
      }
      await sleep(DELAY_MS);
    }
    reset();
    alert(`Terminé : ${ok} sujets créés.`);
    location.reload();
  }

  const STYLE_FORUM =
    'border:solid;border-width:1px;padding:3px;margin-left:5px;margin-right:5px;float:right;cursor:pointer;font-size:11px;line-height:18px;';
  const STYLE_SECOURS =
    'position:fixed;top:60px;right:15px;z-index:999999;padding:6px;background:#fff;' +
    'border:2px solid #333;border-radius:8px;cursor:pointer;';

  function addButton() {
    if (!findNewTopicBtn()) return;
    const bubble = document.querySelector('[onclick*="marquerCommeLu"][class*="categorie_forum"]');

    let btn = document.getElementById('fzz-sujets-btn');
    if (!btn) {
      btn = document.createElement('span');
      btn.id = 'fzz-sujets-btn';
      btn.className = 'categorie_forum';
      btn.title = "Créer un sujet par membre de l'alliance";
      btn.innerHTML = ICON_HTML;
      btn.onclick = () => run(btn);
    }

    if (bubble && bubble.parentElement) {
      // Le bouton a pu être créé en secours (bulle pas encore affichée) : on le remet à sa place.
      if (btn.dataset.mode !== 'forum' || bubble.nextElementSibling !== btn) {
        btn.style.cssText = STYLE_FORUM;
        btn.dataset.mode = 'forum';
        bubble.insertAdjacentElement('afterend', btn);
      }
      // Même encombrement que les boutons voisins (leur taille peut varier selon l'écran).
      if (!btn.dataset.busy) {
        const r = bubble.getBoundingClientRect();
        if (r.width > 0 && r.height > 0) {
          btn.style.boxSizing = 'border-box';
          btn.style.display = 'inline-flex';
          btn.style.alignItems = 'center';
          btn.style.justifyContent = 'center';
          btn.style.width = Math.round(r.width) + 'px';
          btn.style.height = Math.round(r.height) + 'px';
        }
      }
    } else if (btn.dataset.mode !== 'secours' && !btn.isConnected) {
      btn.style.cssText = STYLE_SECOURS;
      btn.dataset.mode = 'secours';
      document.body.appendChild(btn);
    }
  }

  addButton();
  setInterval(addButton, 1000);
}); // fin MODULE 5 · SUJETS-MEMBRES

/* ════════════════════════════════════════════════════════════════════════════
   MODULE CHAINE-TDC — Création chaîne TdC
   Met à jour le récapitulatif du sujet de la chaîne (ID_SUJET) puis le publie.
   ════════════════════════════════════════════════════════════════════════════ */
lancer('CHAINE-TDC', function () {
    "use strict";
    if (!/\/alliance\.php$/i.test(location.pathname) || window.__fzAutonome_chaine_tdc) return;
    window.__fzAutonome_chaine_tdc = true; // évite un double envoi avec le script autonome

    class ChaineTdc {
        static ID_SUJET = '404937';
        static SEUIL_MIGRATION = 0.6;
        static JOURS_PRIORITE = 14;
        static UNITES = { k: 1e3, m: 1e6, g: 1e9, t: 1e12 };

        static clePseudo(pseudo) {
            return String(pseudo || '').trim().toLowerCase();
        }

        static normaliser(texte) {
            return String(texte || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
        }

        static dateValide(annee, mois, jour, heure = 0, minute = 0) {
            if (annee < 100) annee += 2000;
            const date = new Date(annee, mois - 1, jour, heure, minute);
            return date.getFullYear() === annee && date.getMonth() === mois - 1 && date.getDate() === jour
                && date.getHours() === heure && date.getMinutes() === minute ? date : null;
        }

        static dateTexte(texte, reference, futur = true) {
            const m = String(texte || '').match(/^(\d{1,2})\/(\d{1,2})(?:\/(\d{2,4}))?$/);
            if (!m) return null;
            const [, j, mois, annee] = m;
            const an = annee ? Number(annee) : reference.getFullYear();
            let date = this.dateValide(an, Number(mois), Number(j));
            const jourRef = new Date(reference.getFullYear(), reference.getMonth(), reference.getDate());
            if (!annee && date && futur && date < jourRef) date = this.dateValide(an + 1, Number(mois), Number(j));
            if (!annee && date && !futur && date > jourRef) date = this.dateValide(an - 1, Number(mois), Number(j));
            return date;
        }

        static formaterDate(date) {
            return [date.getDate(), date.getMonth() + 1, date.getFullYear() % 100].map(n => String(n).padStart(2, '0')).join('/');
        }

        static mois(texte) {
            const s = this.normaliser(texte).replace(/\./g, '');
            const noms = [/^(jan|janv|janvier)$/, /^(fev|fevr|fevrier)$/, /^(mar|mars)$/, /^(avr|avri|avril)$/, /^mai$/, /^(jun|juin)$/, /^(jul|jui|juil|juillet)$/, /^aout$/, /^(sep|sept|septembre)$/, /^(oct|octobre)$/, /^(nov|novembre)$/, /^(dec|decembre)$/];
            return noms.findIndex(re => re.test(s)) + 1;
        }

        static datePost(texte, maintenant) {
            const s = this.normaliser(texte).replace(/\u00a0/g, ' ');
            const heure = s.match(/\b(\d{1,2})h(\d{2})\b/);
            if (!heure) return null;
            const h = Number(heure[1]), min = Number(heure[2]);
            const numerique = s.match(/\b(\d{1,2})\/(\d{1,2})(?:\/(\d{2,4}))?/);
            const litterale = s.match(/\b(\d{1,2})\s+([a-z]+)\.?(?:\s+(\d{4}|\d{2})(?!\d|h))?/);
            let j, m, an;
            if (numerique) { j = +numerique[1]; m = +numerique[2]; an = numerique[3]; }
            else if (litterale && this.mois(litterale[2])) { j = +litterale[1]; m = this.mois(litterale[2]); an = litterale[3]; }
            else if (/\bhier\b|aujourd['’]hui/.test(s) || /^\s*\d{1,2}h\d{2}\s*$/.test(s)) {
                const d = new Date(maintenant);
                if (/\bhier\b/.test(s)) d.setDate(d.getDate() - 1);
                return this.dateValide(d.getFullYear(), d.getMonth() + 1, d.getDate(), h, min);
            } else return null;
            let date = this.dateValide(an ? +an : maintenant.getFullYear(), m, j, h, min);
            if (!an && date && date > maintenant.getTime() + 300000) date = this.dateValide(maintenant.getFullYear() - 1, m, j, h, min);
            return date;
        }

        static nombre(texte) {
            const s = String(texte || '').replace(/[\u00a0\u202f]/g, ' ').trim();
            const m = s.match(/^(\d+(?:[.,]\d+)?)\s*([kmgt])$/i);
            const n = m ? Math.round(Number(m[1].replace(',', '.')) * this.UNITES[m[2].toLowerCase()])
                : /^(?:\d+|\d{1,3}(?:[ .]\d{3})+)$/.test(s) ? Number(s.replace(/[ .]/g, '')) : NaN;
            return Number.isSafeInteger(n) && n > 0 ? n : null;
        }

        static formaterNombre(n) {
            return n.toLocaleString('fr-FR').replace(/[\u202f\u00a0]/g, ' ');
        }

        static htmlVersBBCode(element) {
            const convertir = node => {
                if (node.nodeType === 3) return node.nodeValue.replace(/[\r\n\t]+/g, ' ').replace(/\u00a0/g, ' ');
                if (node.nodeType !== 1) return '';
                const tag = node.tagName.toLowerCase();
                if (tag === 'br') return '\n';
                if (['script', 'style', 'textarea', 'button', 'input'].includes(tag)) return '';
                // Boutons « Modifier » / « Effacer » du forum, y compris ceux recopiés par une ancienne mise à jour.
                if (tag === 'a' && node.getAttribute('href') === '#' && node.querySelector('img[src$="images/crayon.gif"], img[src$="images/icone/supprimer.gif"]')) return '';
                const texte = Array.from(node.childNodes, convertir).join('');
                if (tag === 'b' || tag === 'strong') return `[b]${texte}[/b]`;
                if (tag === 'i' || tag === 'em') return `[i]${texte}[/i]`;
                if (tag === 'u') return `[u]${texte}[/u]`;
                if (tag === 'a' && node.getAttribute('href')) return `[url=${node.getAttribute('href')}]${texte}[/url]`;
                if (tag === 'img' && node.getAttribute('src')) return `[img]${node.getAttribute('src')}[/img]`;
                if (tag === 'font' && node.getAttribute('color')) return `[color=${node.getAttribute('color')}]${texte}[/color]`;
                if (tag === 'span' && node.style.color) return `[color=${node.style.color}]${texte}[/color]`;
                if (tag === 'center') return `[center]${texte}[/center]`;
                if (['p', 'div', 'li'].includes(tag)) return `${texte}\n`;
                return texte;
            };
            return Array.from(element.childNodes, convertir).join('').replace(/\r/g, '');
        }

        static ligneSimple(ligne) {
            return String(ligne || '').replace(/\[\/?(?:b|i|u|color|url|center)(?:=[^\]]*)?\]/gi, '').replace(/[\u00a0\u202f]/g, ' ').trim();
        }

        static lireLigne(ligne, reference, bloc) {
            const texte = this.ligneSimple(ligne);
            const m = texte.match(/^\s*(⬆️?|↑)?\s*([^:]+?)\s*:\s*([\d.,\s]+(?:[kmgt])?)\s*cm(?:²|2)\s+le\s+(\d{1,2}\/\d{1,2}(?:\/\d{2,4})?)\s*$/i)
                || texte.match(/^\s*(⬆️?|↑)?\s*([\wÀ-ÿ'’-]+)\s+([\d.,\s]+(?:[kmgt])?)\s*cm(?:²|2)\s+le\s+(\d{1,2}\/\d{1,2}(?:\/\d{2,4})?)\s*$/i);
            if (!m) return null;
            const quantite = this.nombre(m[3]);
            const date = this.dateTexte(m[4], reference, bloc === 'file');
            if (!quantite || !date) return null;
            return { pseudo: m[2].trim(), quantite, date, fleche: !!m[1], bloc };
        }

        static cle(entree) {
            return `${this.clePseudo(entree.pseudo)}|${this.formaterDate(entree.date)}`;
        }

        static parserSource(message, maintenant) {
            const lignes = this.htmlVersBBCode(message).split('\n').map(l => l.trim());
            const marqueurs = lignes.map(l => this.normaliser(this.ligneSimple(l)));
            const ch = marqueurs.findIndex(l => /^[^a-z]*chasseurs\b/.test(l));
            const ph = marqueurs.findIndex(l => /^[^a-z]*passeurs? haut\b/.test(l));
            const pb = marqueurs.findIndex(l => /^[^a-z]*passeurs? bas\b/.test(l));
            const floodez = marqueurs.findIndex(l => l.includes('floodez les personnes au-dessus de vous'));
            const retours = marqueurs.findIndex(l => /^[^a-z]*retours? postes\b/.test(l));
            const historique = marqueurs.findIndex(l => /^historique\b/.test(l));
            if (!(ch >= 0 && ch < ph && ph < pb && pb < floodez)) return null;
            if (retours >= 0 && retours <= floodez) return null;
            if (historique >= 0 && historique <= floodez) return null;
            if (retours >= 0 && historique >= 0 && retours >= historique) return null;
            const finTransition = Math.min(
                retours < 0 ? lignes.length : retours,
                historique < 0 ? lignes.length : historique
            );
            const reference = this.infosPost(message, maintenant)?.dateEnvoi || maintenant;
            const debut = lignes.findIndex((l, i) => i > pb && i < floodez && this.lireLigne(l, reference, 'file'));
            const debutChasses = debut < 0 ? floodez : debut;
            const roles = (a, b) => [this.ligneSimple(lignes[a]).replace(/^.*?\b(?:chasseurs|passeurs? (?:haut|bas))\b\s*:?\s*/i, ''), ...lignes.slice(a + 1, b).map(l => this.ligneSimple(l))]
                .flatMap(l => l.split(/[,;|]/)).map(l => l.trim()).filter(Boolean);
            const extraire = (a, b, bloc) => {
                const resultats = [];
                for (const ligne of lignes.slice(a, b)) {
                    if (!this.ligneSimple(ligne)) continue;
                    const entree = this.lireLigne(ligne, reference, bloc);
                    if (!entree) throw new Error(`Ligne non reconnue dans ${bloc} : ${this.ligneSimple(ligne)}`);
                    resultats.push(entree);
                }
                return resultats;
            };
            return {
                roles: { chasseurs: roles(ch, ph), passeursHaut: roles(ph, pb), passeursBas: roles(pb, debutChasses) },
                prefixe: lignes.slice(0, debutChasses),
                transition: lignes.slice(floodez, finTransition),
                file: extraire(debutChasses, floodez, 'file'),
                retours: retours < 0 ? [] : extraire(retours + 1, historique < 0 ? lignes.length : historique, 'retours'),
                historique: historique < 0 ? [] : extraire(historique + 1, lignes.length, 'historique')
            };
        }

        static infosPost(message, maintenant) {
            const auteur = message.previousElementSibling;
            if (!auteur?.classList.contains('auteurForum')) return null;
            const pseudo = auteur.querySelector('a[href*="Pseudo="], a')?.textContent.trim();
            if (!pseudo) return null;
            const dateEnvoi = this.datePost(auteur.querySelector('span')?.textContent || auteur.textContent, maintenant);
            return { pseudo, dateEnvoi };
        }

        static textePost(message) {
            const copie = message.cloneNode(true);
            for (const br of copie.querySelectorAll('br')) br.replaceWith('\n');
            for (const bloc of copie.querySelectorAll('p, div, li')) bloc.append('\n');
            return copie.textContent || '';
        }

        static extraireRetour(texte) {
            const s = this.normaliser(texte);
            return /\brentre(?:e|es|s)?\b/.test(s) || s.includes('vos chasseuses ont conquis');
        }

        static quantiteAnnonce(texte) {
            const s = String(texte).replace(/[\u00a0\u202f]/g, ' ').replace(/\s+/g, ' ').trim();
            const suffixe = s.match(/(?:^|[^\w])((?:\d+(?:[.,]\d+)?)\s*[kmgt])\b/i);
            if (suffixe) return this.nombre(suffixe[1]);
            const produit = s.match(/chasses?\s+lanc[ée]es?\s*:?\s*(\d+)\s*[x×*]\s*(\d{1,3}(?: \d{3})+|\d+)/i);
            if (produit) {
                const n = Number(produit[1]) * this.nombre(produit[2]);
                if (Number.isSafeInteger(n) && n > 0) return n;
            }
            const egal = s.match(/=\s*(\d{1,3}(?: \d{3})+|\d+)(?![\d])/);
            if (egal) return this.nombre(egal[1]);
            const quantites = [...s.matchAll(/(?:^|[^\d])(\d{1,3}(?: \d{3})+|\d+)\s*cm(?:²|2)?(?=\s|$|[.,;])/gi)].map(m => this.nombre(m[1])).filter(Boolean);
            if (quantites.length) return Math.max(...quantites);
            const brut = s.match(/(?:^|\s)(\d{1,3}(?: \d{3})+|\d+)\s+(?:le\s+|retour\s+(?:le\s+)?|dans\s+|$)/i)
                || s.match(/chasses?\s+lanc[ée]es?\s*:?\s*(\d{1,3}(?: \d{3})+|\d+)(?=\s|$)/i)
                || s.match(/(?:^|\s)(\d{1,3}(?: \d{3})+|\d{7,})(?=\s|$)/);
            return brut ? this.nombre(brut[1]) : null;
        }

        static quantiteRetour(texte) {
            const s = String(texte).replace(/[\u00a0\u202f]/g, ' ').replace(/\s+/g, ' ');
            const m = s.match(/(?:^|\s)(\d+(?:[.,]\d+)?\s*[kmgt])\b/i)
                || s.match(/(?:^|\s)(\d{1,3}(?: \d{3})+|\d{7,})(?!\d)/);
            return m ? this.nombre(m[1]) : null;
        }

        static lancement(texte, dateEnvoi, maintenant) {
            if (this.extraireRetour(texte)) return null;
            const s = this.normaliser(texte).replace(/\s+/g, ' ');
            if (!/chasse|lanc|cm|en cours|retour|\bdans\s+\d+\s*j|\d\s*[kmgt]\b|\d{7,}|\d{1,3}(?: \d{3})+|\d+\s+le\s+\d{1,2}\//.test(s)) return null;
            let date = null;
            const relative = s.match(/\bdans\s+(\d+)\s*(?:j|jours?)\b/);
            if (relative && dateEnvoi) {
                date = new Date(dateEnvoi.getFullYear(), dateEnvoi.getMonth(), dateEnvoi.getDate());
                date.setDate(date.getDate() + Number(relative[1]));
            }
            const explicite = s.match(/(?:arrivee?\s*:?\s*|retour\s+(?:le\s+)?|\ble\s+)(\d{1,2}\/\d{1,2}(?:\/\d{2,4})?)/);
            const dates = [...s.matchAll(/\b\d{1,2}\/\d{1,2}(?:\/\d{2,4})?\b/g)];
            if (explicite) {
                date = this.dateTexte(explicite[1], dateEnvoi || maintenant);
                if (!date) return null;
            }
            if (!date) {
                const mois = s.match(/\b(\d{1,2})\s+([a-z]+)\.?(?:\s+(\d{4}))?/);
                if (mois && this.mois(mois[2])) date = this.dateTexte(`${mois[1]}/${this.mois(mois[2])}${mois[3] ? '/' + mois[3] : ''}`, dateEnvoi || maintenant);
            }
            if (!date && dates.length) date = this.dateTexte(dates.at(-1)[0], dateEnvoi || maintenant);
            const quantite = this.quantiteAnnonce(texte);
            return quantite && date && Number.isFinite(date.getTime()) ? { quantite, date } : null;
        }

        static analyser(messages, terrainMap = new Map(), maintenant = new Date()) {
            const liste = Array.from(messages);
            let source, indexSource = -1;
            for (let i = liste.length - 1; i >= 0; i--) {
                source = this.parserSource(liste[i], maintenant);
                if (source) { indexSource = i; break; }
            }
            if (!source) throw new Error('Récapitulatif de la chaîne TdC introuvable.');
            const etat = new Map();
            const changements = { lancements: 0, retours: 0, migrations: 0, doublons: 0, archives: 0 };
            // Pour une même chasse, conserver l'état le plus avancé.
            for (const bloc of ['historique', 'retours', 'file']) {
                for (const entree of source[bloc]) {
                    const cle = this.cle(entree);
                    if (etat.has(cle)) changements.doublons++;
                    else etat.set(cle, { ...entree });
                }
            }
            const joueurs = pseudo => [...etat.values()].filter(e => this.clePseudo(e.pseudo) === this.clePseudo(pseudo));
            const autorises = new Set(Object.values(source.roles).flat().map(p => this.clePseudo(p)));
            for (const message of liste.slice(indexSource + 1)) {
                const infos = this.infosPost(message, maintenant);
                if (!infos) continue;
                const { pseudo, dateEnvoi } = infos;
                const entrees = joueurs(pseudo);
                if (!autorises.has(this.clePseudo(pseudo)) && !entrees.length) continue;
                const texte = this.textePost(message);
                const actifs = entrees.filter(e => e.bloc === 'file');
                const explicite = this.extraireRetour(texte);
                const lancement = explicite ? null : this.lancement(texte, dateEnvoi, maintenant);
                if (explicite || (actifs.length && !lancement && this.quantiteRetour(texte))) {
                    // Quantité et date initiales conservées. Retour déjà prioritaire : rien à faire.
                    for (const e of actifs) { e.bloc = 'retours'; changements.retours++; }
                    continue;
                }
                if (!lancement) continue;
                const entree = { pseudo, ...lancement, fleche: true, bloc: 'file' };
                const cle = this.cle(entree);
                if (etat.has(cle)) continue;
                for (const e of entrees.filter(e => e.bloc === 'retours')) { e.bloc = 'historique'; changements.archives++; }
                etat.set(cle, entree);
                changements.lancements++;
            }
            const seuil = new Date(maintenant.getTime() - this.JOURS_PRIORITE * 86400000);
            for (const e of etat.values()) {
                // Archiver les retours déjà présents, pas ceux détectés au cours de cette analyse.
                if (e.bloc === 'retours' && e.date < seuil && source.retours.some(r => this.cle(r) === this.cle(e))) {
                    e.bloc = 'historique'; changements.archives++;
                }
                if (e.bloc !== 'file' || e.date >= maintenant) continue;
                const terrain = terrainMap.get(this.clePseudo(e.pseudo));
                if (Number.isFinite(terrain) && terrain > e.quantite * this.SEUIL_MIGRATION) {
                    e.bloc = 'retours'; changements.migrations++;
                }
            }
            const res = { ...source, changements, indexSource, aChange: changements.lancements + changements.retours + changements.migrations + changements.doublons + changements.archives > 0 };
            for (const bloc of ['file', 'retours', 'historique']) {
                res[bloc] = [...etat.values()].filter(e => e.bloc === bloc);
                if (bloc !== 'retours') res[bloc].sort((a, b) => a.date - b.date);
            }
            return res;
        }

        static reconstruire(etat) {
            const ligne = (e, fleche, gras) => `${fleche && e.fleche ? '⬆️ ' : ''}${e.pseudo} : ${this.formaterNombre(e.quantite)} cm² le ${gras ? '[b]' : ''}${this.formaterDate(e.date)}${gras ? '[/b]' : ''}`;
            const bloc = (titre, couleur, entrees) => `[color=${couleur}][b]${titre}[/b]${entrees.length ? '\n' + entrees.map(e => ligne(e, false, false)).join('\n') : ''}[/color]`;
            return [etat.prefixe.join('\n').trimEnd(), etat.file.map(e => ligne(e, true, true)).join('\n'), etat.transition.join('\n').trim(), bloc('RETOURS POSTES :', '#c5130f', etat.retours), ...(etat.historique.length ? [bloc('HISTORIQUE :', '#808082', etat.historique)] : [])].filter(Boolean).join('\n\n');
        }

        static terrains(root) {
            const map = new Map();
            const table = root.querySelector('#tabMembresAlliance');
            if (!table) throw new Error('Tableau des membres introuvable.');
            let indexTerrain = -1;
            for (const tr of table.querySelectorAll('tr')) {
                if (tr.querySelector('a[href*="Membre.php?Pseudo="]')) break;
                let index = 0;
                for (const td of tr.cells) {
                    if (/^(?:terrain(?: de chasse)?|tdc)(?:\s*\(.*\))?$/i.test(td.textContent.trim())) indexTerrain = index;
                    index += td.colSpan || 1;
                }
                if (indexTerrain >= 0) break;
            }
            const nbColonnes = Array.from(table.rows[0]?.cells || []).reduce((n, td) => n + (td.colSpan || 1), 0);
            for (const tr of table.querySelectorAll('tr')) {
                const lien = tr.querySelector('a[href*="Membre.php?Pseudo="]');
                const cellule = lien?.closest('td');
                if (!cellule) continue;
                // À défaut d’en-tête explicite, reprendre les indices de EE-Admin v6.
                const index = indexTerrain >= 0 ? indexTerrain
                    : cellule.cellIndex === 3 ? (nbColonnes >= 11 ? 5 : 4) : cellule.cellIndex + 2;
                const td = tr.cells[index];
                if (!td) throw new Error('Colonne TdC introuvable pour ' + lien.textContent.trim() + '.');
                const n = this.nombre(td.textContent);
                if (n !== null) map.set(this.clePseudo(lien.textContent), n);
                else if (/^\s*0\s*$/.test(td.textContent)) map.set(this.clePseudo(lien.textContent), 0);
                else throw new Error('TdC illisible pour ' + lien.textContent.trim() + '.');
            }
            if (!map.size) throw new Error('Aucun TdC lisible dans le tableau des membres.');
            return map;
        }

        static async attendreTerrains(root, delai = 10000) {
            const debut = Date.now();
            let erreur;
            while (Date.now() - debut < delai) {
                try {
                    return this.terrains(root);
                } catch (e) {
                    erreur = e;
                }
                await new Promise(resolve => setTimeout(resolve, 150));
            }
            throw new Error('Page Membres : ' + (erreur?.message || 'tableau non chargé.'));
        }
    }

    class ChaineTdcForum {
        static ID_BOUTON = 'fz_boutonChaineTdc';
        static CLE_ETAT = 'fz-chaine-tdc-maj';
        static HASH_MAJ = '#fz-maj-chaine-tdc';
        static DELAI_MAX = 5 * 60 * 1000;
        static enCours = false;
        static init() {
            if (location.hostname !== 's1.fourmizzz.fr' || !this.pseudo) return;
            this.rendreBouton();
            let timer;
            new MutationObserver(mutations => {
                const concerne = mutations.some(m => (m.target.nodeType === 1 && m.target.closest('#forum, #menuAlliance'))
                    || [...m.addedNodes].some(n => n.nodeType === 1 && (n.matches('#forum, #menuAlliance') || n.querySelector('#forum, #menuAlliance'))));
                if (!concerne) return;
                clearTimeout(timer);
                timer = setTimeout(() => this.rendreBouton(), 150);
            }).observe(document.body, {childList: true, subtree: true});
            return this.reprendre();
        }

        static get pseudo() {
            return document.getElementById('pseudo')?.textContent.trim() ?? '';
        }

        static icone(modele) {
            const svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="black" stroke-width="2" stroke-linecap="round"><path d="M10 13a5 5 0 0 0 7 0l3-3a5 5 0 0 0-7-7l-2 2M14 11a5 5 0 0 0-7 0l-3 3a5 5 0 0 0 7 7l2-2"/></svg>';
            const url = 'data:image/svg+xml;utf8,' + encodeURIComponent(svg);
            const span = document.createElement('span');
            span.style.cssText = `-webkit-mask:url("${url}") center/contain no-repeat;mask:url("${url}") center/contain no-repeat;min-width:18px;min-height:18px;`;
            span.style.setProperty('background', getComputedStyle(modele).color, 'important');
            return span;
        }

        static repondre(forum) {
            return Array.from(forum?.querySelectorAll('[onclick*="xajax_repondre("]') || []).find(e => {
                const m = e.getAttribute('onclick')?.match(/\bxajax_repondre\(\s*['"]?(\d+)['"]?\s*\)/);
                return m && m[1] === ChaineTdc.ID_SUJET;
            }) || null;
        }

        static rendreBouton() {
            const forum = document.getElementById('forum');
            const existant = document.getElementById(this.ID_BOUTON);
            const menu = document.getElementById('menuAlliance');
            const modele = menu?.querySelector('a.boutonMembres, a[href="alliance.php?Membres"]');
            const valide = this.pseudo && location.pathname.toLowerCase() === '/alliance.php'
                && this.repondre(forum) && forum.querySelector('.messageForum') && modele;
            if (!valide) {
                existant?.closest('li')?.remove();
                return;
            }
            let lien = existant;
            if (!lien) {
                lien = document.createElement('a');
                lien.id = this.ID_BOUTON;
                lien.href = '#';
                lien.className = modele.className;
                lien.title = 'Mettre à jour le récapitulatif de la chaîne TdC';
                lien.append(this.icone(modele), document.createTextNode('Chaîne TdC'));
                lien.addEventListener('click', event => {
                    event.preventDefault();
                    this.demarrer();
                });
                document.createElement('li').append(lien);
            }
            // Juste après « Chasseurs » s'il est présent, sinon en fin de menu.
            const chasseurs = document.getElementById('fz_boutonChasseurs');
            if (chasseurs?.parentElement === menu) {
                if (chasseurs.nextElementSibling !== lien.parentElement) chasseurs.after(lien.parentElement);
            } else if (lien.parentElement.parentElement !== menu) {
                menu.append(lien.parentElement);
            }
        }

        static lireEtat() {
            try {
                const etat = JSON.parse(sessionStorage.getItem(this.CLE_ETAT) || 'null');
                if (etat && etat.sujet === ChaineTdc.ID_SUJET && etat.pseudo === this.pseudo
                    && Number.isFinite(etat.ts) && Date.now() - etat.ts >= 0
                    && Date.now() - etat.ts <= this.DELAI_MAX) return etat;
            } catch (e) {
                console.error('Chaîne TdC : état illisible.', e);
            }
            sessionStorage.removeItem(this.CLE_ETAT);
            return null;
        }

        static sauvegarder(etat) {
            sessionStorage.setItem(this.CLE_ETAT, JSON.stringify(etat));
        }

        static demarrer() {
            if (this.enCours || !this.repondre(document.getElementById('forum'))) return;
            if (document.getElementById('message')) {
                alert('Chaîne TdC : une réponse est déjà ouverte.');
                return;
            }
            this.enCours = true;
            try {
                this.sauvegarder({ sujet: ChaineTdc.ID_SUJET, pseudo: this.pseudo, ts: Date.now(), etape: 'membres' });
                location.href = '/alliance.php?Membres' + this.HASH_MAJ;
            } catch (e) {
                this.enCours = false;
                sessionStorage.removeItem(this.CLE_ETAT);
                alert(`Chaîne TdC : ${e.message || e}`);
            }
        }

        static async reprendre() {
            if (location.hash !== this.HASH_MAJ || this.enCours) return;
            const etat = this.lireEtat();
            if (!etat) return;
            this.enCours = true;
            try {
                if (etat.etape === 'membres' && location.search === '?Membres') {
                    // Comme dans EE-Admin : attendre le tableau sur la véritable page Membres.
                    const terrains = await ChaineTdc.attendreTerrains(document);
                    this.sauvegarder({ ...etat, etape: 'forum', terrains: [...terrains] });
                    location.replace('/alliance.php?forum_menu' + this.HASH_MAJ);
                    return;
                }
                if (etat.etape !== 'forum' || location.search !== '?forum_menu' || !Array.isArray(etat.terrains)) {
                    throw new Error('Étape de mise à jour inattendue.');
                }
                // Consommer l’état avant toute publication : pas de réenvoi sur rechargement.
                sessionStorage.removeItem(this.CLE_ETAT);
                const ouvrir = await this.attendre(() => typeof window.xajax_callGetTopic === 'function' && window.xajax_callGetTopic,
                    10000, 'Impossible d’ouvrir le topic de la chaîne.');
                ouvrir.call(window, Number(ChaineTdc.ID_SUJET));
                await this.attendre(() => {
                    const forum = document.getElementById('forum');
                    return this.repondre(forum) && forum.querySelector('.messageForum');
                }, 10000, 'Le topic de la chaîne n’a pas été chargé.');
                history.replaceState(history.state, '', location.pathname + location.search);
                this.enCours = false;
                await this.mettreAJour(new Map(etat.terrains));
            } catch (e) {
                sessionStorage.removeItem(this.CLE_ETAT);
                console.error('Chaîne TdC :', e);
                alert(`Chaîne TdC : ${e.message || e}`);
            } finally {
                this.enCours = false;
                this.rendreBouton();
            }
        }

        static async attendre(condition, delai = 10000, erreur = 'Le formulaire de réponse du forum n’est pas disponible.') {
            const debut = Date.now();
            while (Date.now() - debut < delai) {
                const resultat = condition();
                if (resultat) return resultat;
                await new Promise(resolve => setTimeout(resolve, 100));
            }
            throw new Error(erreur);
        }

        static async mettreAJour(terrains) {
            if (this.enCours) return;
            const forum = document.getElementById('forum');
            const repondre = this.repondre(forum);
            if (!repondre || document.getElementById('message')) return;
            this.enCours = true;
            try {
                if (!(terrains instanceof Map) || !terrains.size) throw new Error('Aucun TdC récupéré sur la page Membres.');
                const messages = Array.from(forum.querySelectorAll('.messageForum'));
                const etat = ChaineTdc.analyser(messages, terrains);
                if (document.getElementById('forum') !== forum || this.repondre(forum) !== repondre || document.getElementById('message')) {
                    throw new Error('Le topic a changé pendant l’analyse.');
                }
                if (!etat.aChange) {
                    alert('Chaîne TdC : aucune modification à publier.');
                    return;
                }
                const c = etat.changements;
                if (!confirm(`Publier le récapitulatif de la chaîne TdC ?\nLancements : ${c.lancements}\nRetours : ${c.retours}\nMigrations : ${c.migrations}\nDoublons : ${c.doublons}\nArchives : ${c.archives}`)) return;
                const titre = forum.querySelector('h2')?.textContent;
                const nombreAvant = forum.querySelectorAll('.messageForum').length;
                // Ouvrir la réponse native sur le topic vérifié, uniquement après le clic utilisateur.
                repondre.click();
                const formulaire = await this.attendre(() => {
                    const f = document.getElementById('forum');
                    if (f !== forum || f.querySelector('h2')?.textContent !== titre) throw new Error('Le topic a changé pendant l’ouverture de la réponse.');
                    const champ = document.querySelector('textarea#message');
                    const envoyer = document.getElementById('repondre_focus');
                    return champ && envoyer ? { champ, envoyer } : null;
                });
                if (formulaire.champ.value.trim()) throw new Error('Une réponse est déjà en cours de rédaction.');
                formulaire.champ.dataset.fzSansCouleur = '1';
                formulaire.champ.value = ChaineTdc.reconstruire(etat);
                formulaire.champ.dispatchEvent(new Event('input', { bubbles: true }));
                // Publication native, déclenchée exclusivement par le clic sur Chaîne TdC.
                formulaire.envoyer.click();
                try {
                    await this.attendre(() => {
                        const f = document.getElementById('forum');
                        if (!f || f.querySelector('h2')?.textContent !== titre) return false;
                        const posts = Array.from(f.querySelectorAll('.messageForum'));
                        if (posts.length <= nombreAvant) return false;
                        const dernier = ChaineTdc.parserSource(posts.at(-1), new Date());
                        if (!dernier) return false;
                        const signature = e => `${ChaineTdc.cle(e)}|${e.quantite}`;
                        return ['file', 'retours', 'historique'].every(bloc => {
                            const a = dernier[bloc].map(signature).sort();
                            const b = etat[bloc].map(signature).sort();
                            return a.length === b.length && a.every((v, i) => v === b[i]);
                        });
                    });
                } catch (e) {
                    throw new Error('Envoi déclenché, mais publication non confirmée. Vérifiez le topic avant de recommencer.');
                }
            } catch (e) {
                console.error('Chaîne TdC :', e);
                alert(`Chaîne TdC : ${e.message || e}`);
            } finally {
                this.enCours = false;
                this.rendreBouton();
            }
        }
    }

    ChaineTdcForum.init();
}); // fin MODULE CHAINE-TDC

/* ══════════════════════════════════════════════════════════════════════
   MODULE 6/10 · REPLACER-ARMEE — Bouton « Replacer l'armée » (page Armée)
   ══════════════════════════════════════════════════════════════════════ */
lancer('REPLACER-ARMEE', function () {
  'use strict';

  if (!location.pathname.toLowerCase().endsWith('/armee.php')) return;

  const DEFAUT_TERRAIN = 1;
  const DEFAUT_DOME = 0;
  const DEBUG = false;
  const CLE_REGLAGES = 'bao_replacer_armee';
  const lireReglages = () => {
    try {
      const r = JSON.parse(localStorage.getItem(CLE_REGLAGES));
      if (r && Number.isInteger(r.terrain) && Number.isInteger(r.dome) && r.terrain >= 0 && r.dome >= 0) return r;
    } catch (e) {}
    return { terrain: DEFAUT_TERRAIN, dome: DEFAUT_DOME };
  };
  const ecrireReglages = (r) => { try { localStorage.setItem(CLE_REGLAGES, JSON.stringify(r)); } catch (e) {} };
  let ANTISONDE_TERRAIN = lireReglages().terrain;
  let ANTISONDE_DOME = lireReglages().dome;

  const ID_JEU = [1, 2, 3, 4, 5, 6, 14, 7, 8, 9, 10, 13, 11, 12];
  const NOMS = ["jeune soldate naine", "soldate naine", "naine d'elite", "jeune soldate", "soldate", "concierge",
    "concierge d'elite", "artilleuse", "artilleuse d'elite", "soldate d'elite", "tank", "tank d'elite", "tueuse", "tueuse d'elite"];
  const cle = (s) => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[’‘]/g, "'")
    .toLowerCase().trim().split(/\s+/).map((w) => w.replace(/s$/, '')).join(' ');
  const CLES = NOMS.map(cle);
  const num = (t) => parseInt(String(t || '').replace(/\D/g, ''), 10) || 0;

  const lignes = Array.from(document.querySelectorAll('.simulateur tr[align=center]')).slice(0, 14);
  const champT = document.getElementById('t');
  const premiereLigne = document.querySelector('.simulateur tr');
  if (lignes.length < 14 || !champT || !premiereLigne || document.getElementById('bao_replacerArmee')) return;

  const T = new Array(14).fill(0), D = new Array(14).fill(0), L = new Array(14).fill(0);
  lignes.forEach((tr, i) => {
    const nom = tr.querySelector('.pas_sur_telephone');
    let k = nom ? CLES.indexOf(cle(nom.textContent)) : -1;
    if (k < 0) k = i;
    const tds = Array.from(tr.querySelectorAll('td'));
    T[k] = num(tr.querySelector('td:nth-child(3) span')?.textContent);
    let d = 0;
    tds.slice(3, tds.length - 2).forEach((td) => { const v = num(td.textContent); if (v) d = v; });
    D[k] = d;
    L[k] = tds.length >= 2 ? num(tds[tds.length - 2].textContent) : 0;
  });

  const premiere = () => { for (let i = 0; i < 14; i++) if (T[i] + D[i] + L[i] > 0) return i; return -1; };
  const bienPlace = (ind, nbT, nbD) => {
    if (ind < 0) return false;
    for (let i = 0; i < 14; i++) if ((T[i] > 0 || D[i] > 0) && i !== ind) return false;
    if (T[ind] + D[ind] + L[ind] > nbT + nbD) {
      if (D[ind] > nbD || D[ind] < nbD * 0.9 || T[ind] > nbT || T[ind] < nbT * 0.9) return false;
    }
    return true;
  };
  const alea = (v) => Math.round(Math.random() * (v - v * 0.9) + v * 0.9);

  const tr = document.createElement('tr');
  tr.innerHTML = "<td colspan='10' style='text-align:right'><span id='bao_msgReplacer' style='margin-right:8px'></span>" +
    "Terrain <input type='number' min='0' step='1' id='bao_nbTerrain' value='" + ANTISONDE_TERRAIN + "' style='width:70px;margin:0 8px 0 2px'>" +
    "Dôme <input type='number' min='0' step='1' id='bao_nbDome' value='" + ANTISONDE_DOME + "' style='width:70px;margin:0 8px 0 2px'>" +
    "<button type='button' id='bao_replacerArmee'>Replacer l'armée</button>" +
    "<div id='bao_debug' style='text-align:left;font-size:11px;word-break:break-all;margin-top:4px'></div></td>";
  premiereLigne.parentNode.insertBefore(tr, premiereLigne.nextSibling);
  const champTerrain = document.getElementById('bao_nbTerrain');
  const champDome = document.getElementById('bao_nbDome');
  const bouton = document.getElementById('bao_replacerArmee');
  const msg = document.getElementById('bao_msgReplacer');

  const debug = document.getElementById('bao_debug');
  if (!DEBUG) debug.style.display = 'none';
  const trace = (texte) => { debug.appendChild(document.createElement('div')).textContent = texte; };
  bouton.addEventListener('click', () => {
    debug.textContent = '';
    trace('Clic reçu.');
    try { surClic(); } catch (e) { msg.textContent = 'Exception : ' + e.message; trace('Exception : ' + (e.stack || e.message)); }
  });
  const surClic = () => {
    const t = parseInt(champTerrain.value, 10), d = parseInt(champDome.value, 10);
    if (!(t >= 0) || !(d >= 0)) { msg.textContent = 'Quantités invalides.'; return; }
    ANTISONDE_TERRAIN = t; ANTISONDE_DOME = d;
    ecrireReglages({ terrain: t, dome: d });
    const ind = premiere();
    if (ind < 0) { msg.textContent = "Aucune unité n'est transférable."; return; }
    const dispo = T[ind] + D[ind] + L[ind];
    let nbD, nbT;
    if (dispo >= ANTISONDE_DOME + ANTISONDE_TERRAIN) {
      if (bienPlace(ind, ANTISONDE_TERRAIN, ANTISONDE_DOME)) { msg.textContent = 'Votre armée est déjà placée correctement.'; return; }
      nbD = alea(ANTISONDE_DOME); if (dispo < nbD) nbD = alea(dispo);
      const reste = dispo - nbD;
      nbT = alea(ANTISONDE_TERRAIN); if (reste < nbT) nbT = alea(reste);
    } else {
      if (bienPlace(ind, 1, dispo * 0.3)) { msg.textContent = 'Votre armée est déjà placée correctement.'; return; }
      nbD = Math.round(dispo * 0.3); nbT = 1;
    }
    let securite = champT.name + '=' + encodeURIComponent(champT.value);
    const etat = (doc) => {
      const l = Array.from(doc.querySelectorAll('.simulateur tr[align=center]')).slice(0, 14);
      const tr = l.find((x, i) => { const n = x.querySelector('.pas_sur_telephone'); const k = n ? CLES.indexOf(cle(n.textContent)) : i; return (k < 0 ? i : k) === ind; });
      if (!tr) return 'ligne introuvable';
      const tds = Array.from(tr.querySelectorAll('td'));
      let d = 0; tds.slice(3, tds.length - 2).forEach((td) => { const v = num(td.textContent); if (v) d = v; });
      return 'terrain ' + num(tr.querySelector('td:nth-child(3) span')?.textContent) + ', dôme ' + d + ', loge ' + num(tds[tds.length - 2]?.textContent);
    };
    const poster = (q) => fetch(location.origin + '/Armee.php?' + q + '&' + securite, { method: 'GET', credentials: 'same-origin' })
      .then((r) => {
        if (!r.ok) throw new Error('HTTP ' + r.status);
        return r.text().then((html) => {
          const doc = new DOMParser().parseFromString(html, 'text/html');
          const nouveau = doc.getElementById('t');
          if (nouveau && nouveau.name) securite = nouveau.name + '=' + encodeURIComponent(nouveau.value);
          trace('→ ' + q.replace(/&?ChoixUnite=/, ' unité=') + ' : HTTP ' + r.status + ' | ' + etat(doc));
          return html;
        });
      });
    const probleme = (html) => {
      const texte = new DOMParser().parseFromString(html, 'text/html').body.textContent.replace(/\s+/g, ' ');
      const m = texte.match(/[^.!?]{0,80}(impossible|pas assez|trop de|erreur|refus|invalide|limite)[^.!?]{0,120}/i);
      return m ? m[0].trim() : '';
    };
    const transferer = (dest, nb) => {
      if (nb <= 0) return Promise.resolve('');
      const lieu = dest === 2 ? 'Dôme' : 'Terrain';
      return poster('Transferer=Envoyer&LieuOrigine=3&LieuDestination=' + dest + '&ChoixUnite=unite' + ID_JEU[ind] + '&nbTroupes=' + nb)
        .then((html) => { const p = probleme(html); console.info('[Boîte à outils] REPLACER-ARMEE', lieu, nb, p || 'ok'); return p ? lieu + ' (' + nb + ') : ' + p : ''; });
    };
    bouton.disabled = true; msg.textContent = DEBUG ? 'Placement en cours…' : '';
    const problemes = [];
    poster('deplacement=3')
      .then(() => transferer(2, nbD))
      .then((p) => { if (p) problemes.push(p); return transferer(1, nbT); })
      .then((p) => {
        if (p) problemes.push(p);
        if (problemes.length) { msg.textContent = problemes.join(' | ') + ' — rechargez la page pour voir l\'état réel.'; bouton.disabled = false; }
        else if (DEBUG) { msg.textContent = 'Terminé — rechargez la page.'; bouton.disabled = false; }
        else location.href = '/Armee.php';
      })
      .catch((e) => { console.error('[Boîte à outils] REPLACER-ARMEE', e); msg.textContent = 'Erreur : ' + e.message; trace('Erreur : ' + e.message); bouton.disabled = false; });
  };
});

/* ══════════════════════════════════════════════════════════════════════
   MODULE 7/10 · EXPORT-ARMEE — Export autonome de l'armée (page Armée)
   ══════════════════════════════════════════════════════════════════════ */
lancer('EXPORT-ARMEE', function () {
  'use strict';

  if (!location.pathname.toLowerCase().endsWith('/armee.php')) return;
  if (document.getElementById('bao_exportArmeeBtn')) return;

    const DECALAGE_BOUTON = -8;
    const NB_LIEUX = 3;
    const NOMS_UNITES = [
      'Jeune Soldate Naine', 'Soldate Naine', 'Naine d’Élite',
      'Jeune Soldate', 'Soldate', 'Concierge', 'Concierge d’Élite',
      'Artilleuse', 'Artilleuse d’Élite', 'Soldate d’Élite',
      'Tank', 'Tank d’Élite', 'Tueuse', 'Tueuse d’Élite'
    ];

    const UNITES = FZ_UNITES;

    const STATS_DOM = {
      'Vie': 'Vie',
      'Dégats en attaque': 'Attaque',
      'Dégats en défenses': 'Défense',
      'Consommation journalière': 'Conso/jour',
      'Effectif total': 'Effectif'
    };

    const nettoie = (s) => (s || '').replace(/[\s\u00a0\u202f]+/g, ' ').trim();

    const versNombre = (s) => {
      const t = nettoie(s);
      if (!/\d/.test(t)) return null;
      const n = parseInt(t.replace(/[^\d-]/g, '').replace(/^-+$/, ''), 10);
      return isNaN(n) ? null : n;
    };

    const fmt = (n) => {
      if (n === null || n === undefined || !Number.isFinite(n)) return '-';
      return String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
    };

    function normUnite(s) {
      return nettoie(s)
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/[’‘']/g, "'")
        .toLowerCase();
    }

    function indexUniteParNom(nom) {
      const n = normUnite(nom);
      const idxDirect = NOMS_UNITES.findIndex((u) => normUnite(u) === n);
      if (idxDirect >= 0) return idxDirect;
      if (n.includes('jeune soldate naine')) return 0;
      if (n.includes('soldate naine')) return 1;
      if (n.includes('naine')) return 2;
      if (n.includes('jeune soldate')) return 3;
      if (n.includes('concierge') && n.includes('elite')) return 6;
      if (n.includes('concierge')) return 5;
      if (n.includes('artilleuse') && n.includes('elite')) return 8;
      if (n.includes('artilleuse')) return 7;
      if (n.includes('soldate') && n.includes('elite')) return 9;
      if (n.includes('soldate')) return 4;
      if (n.includes('tank') && n.includes('elite')) return 11;
      if (n.includes('tank')) return 10;
      if (n.includes('tueuse') && n.includes('elite')) return 13;
      if (n.includes('tueuse')) return 12;
      return -1;
    }

    function sommeStat(unites, coefs) {
      return unites.reduce((acc, v, i) => acc + (v || 0) * (coefs[i] || 0), 0);
    }

    function vieLieu(unites, bouclier, lieuIdx, niveauLieu) {
      const base = sommeStat(unites, UNITES.VIE);
      let total = base + Math.round((base * (bouclier || 0)) / 10);
      if (lieuIdx === 1) total += Math.round((base * ((niveauLieu || 0) + 2)) / 20);
      else if (lieuIdx === 2) total += Math.round((base * (((niveauLieu || 0) + 2) * 3)) / 20);
      return total;
    }

    function statArmee(unites, coefs, armes) {
      const base = sommeStat(unites, coefs);
      return base + Math.round((base * (armes || 0)) / 10);
    }

    function consoJour(unites, lieuIdx) {
      return sommeStat(unites, UNITES.COUT) * 0.05 * (lieuIdx + 1);
    }

    async function lireNiveauxJeu() {
      try { return await FZ_NIVEAUX.lire(); }
      catch (_) { return { t: Date.now(), constr: [], rech: [] }; }
    }

    function trouverTableArmee() {
      const tables = Array.from(document.querySelectorAll('table.simulateur'));
      return tables.find((t) => /Garnison/i.test(t.textContent)) || tables[0] || null;
    }

    function cellulesParLieu(tr) {
      const res = new Array(NB_LIEUX).fill(null);
      let pos = 0;
      Array.from(tr.children).slice(1).forEach((td) => {
        const groupe = Math.floor(pos / 3);
        const txt = nettoie(td.textContent);
        if (groupe < NB_LIEUX && /\d/.test(txt) && res[groupe] === null) res[groupe] = txt;
        pos += td.colSpan || 1;
      });
      return res;
    }

    function extraireLieux(table) {
      const lieux = [];
      const seen = new Set();

      for (const tr of table.querySelectorAll('tr')) {
        const cells = Array.from(tr.querySelectorAll('th, td'));
        const trouvesDansLigne = [];

        for (const cell of cells) {
          if (cell.querySelector('input, select, form')) continue;

          const spanTitre = cell.querySelector('span[title*="niveau"], [title*="niveau"]');
          const titreTxt = nettoie(spanTitre?.getAttribute('title') || '');
          const matchTitre = titreTxt.match(/^(.*?)(?:\s*Impériale)?\s*:\s*niveau\s*(\d+)/i);

          const clone = cell.cloneNode(true);
          clone.querySelectorAll('a, img, script, style').forEach((el) => el.remove());
          const visibleTxt = nettoie(clone.textContent).replace(/Tout déplacer ici/gi, '').trim();
          const matchVisible = visibleTxt.match(/^(Terrain de Chasse|Dôme|Loge(?:\s+Impériale)?)(?:\s*\((\d+)\))?$/i);

          if (!matchTitre && !matchVisible) continue;

          const nomBrut = nettoie((matchVisible?.[1] || matchTitre?.[1] || '')).replace(/\s+Impériale$/i, '');
          const niveauStr = matchTitre?.[2] || matchVisible?.[2] || null;
          const niveau = niveauStr ? parseInt(niveauStr, 10) : null;

          if (!nomBrut) continue;
          const cle = `${nomBrut.toLowerCase()}|${niveau ?? ''}`;
          if (!seen.has(cle)) {
            seen.add(cle);
            trouvesDansLigne.push({ nom: nomBrut, niveau });
          }
        }

        if (trouvesDansLigne.length) {
          lieux.push(...trouvesDansLigne);
          if (lieux.length >= NB_LIEUX) break;
        }
      }

      return lieux.slice(0, NB_LIEUX);
    }

    async function extraire() {
      const table = trouverTableArmee();
      if (!table) return null;

      const lieux = extraireLieux(table);
      const unitesTotales = {};
      const parLieu = [
        Array(14).fill(0),
        Array(14).fill(0),
        Array(14).fill(0)
      ];
      const statsDom = {};
      let aStatsDom = false;

      table.querySelectorAll('tr').forEach((tr) => {
        const premier = tr.children[0];
        if (!premier) return;

        const divNom = premier.querySelector('div.pas_sur_telephone');
        if (divNom) {
          const nom = nettoie(divNom.textContent);
          const idxUnite = indexUniteParNom(nom);
          const vals = cellulesParLieu(tr).map(versNombre);
          vals.forEach((v, lieuIdx) => {
            if (v) {
              unitesTotales[nom] = (unitesTotales[nom] || 0) + v;
              if (idxUnite >= 0 && lieuIdx < NB_LIEUX) {
                parLieu[lieuIdx][idxUnite] += v;
              }
            }
          });
          return;
        }

        const titre = tr.getAttribute('title');
        if (titre && STATS_DOM[titre]) {
          const label = STATS_DOM[titre];
          if (statsDom[label] === undefined) statsDom[label] = 0;
          cellulesParLieu(tr).forEach((txt) => {
            statsDom[label] += versNombre(txt) || 0;
          });
          aStatsDom = true;
        }
      });

      const nivDome = lieux.find((l) => /d[ôo]me/i.test(l.nom))?.niveau ?? 0;
      const nivLoge = lieux.find((l) => /loge/i.test(l.nom))?.niveau ?? 0;

      const niveaux = await lireNiveauxJeu();
      const hasRech = Array.isArray(niveaux.rech) && niveaux.rech.length > 0;
      const bouclier = hasRech ? (niveaux.rech[1] || 0) : null;
      const armes = hasRech ? (niveaux.rech[2] || 0) : null;

      let statsCalculees = null;
      if (aStatsDom) {
        statsCalculees = statsDom;
      } else if (hasRech) {
        const vieTot = [0, 1, 2].reduce((acc, l) => acc + vieLieu(parLieu[l], bouclier, l, l === 1 ? nivDome : nivLoge), 0);
        const attTot = [0, 1, 2].reduce((acc, l) => acc + statArmee(parLieu[l], UNITES.ATT, armes), 0);
        const defTot = [0, 1, 2].reduce((acc, l) => acc + statArmee(parLieu[l], UNITES.DEF, armes), 0);
        const consoTot = [0, 1, 2].reduce((acc, l) => acc + consoJour(parLieu[l], l), 0);
        statsCalculees = {
          'Vie': vieTot,
          'Attaque': attTot,
          'Défense': defTot,
          'Conso/jour': consoTot
        };
      }

      return {
        lieux,
        armes,
        bouclier,
        unites: unitesTotales,
        stats: statsCalculees
      };
    }

    function enTexte(t) {
      const lignes = [];

      const lieuxAvecNiveau = (t.lieux || []).filter((l) => l.niveau !== null);
      const ligneHaut = lieuxAvecNiveau.map((l) => `${l.nom} : ${l.niveau}`);
      if (t.armes !== null) ligneHaut.push(`Armes : ${fmt(t.armes)}`);
      if (t.bouclier !== null) ligneHaut.push(`Bouclier : ${fmt(t.bouclier)}`);

      if (ligneHaut.length) {
        lignes.push(ligneHaut.join(' | '));
        lignes.push('--');
      }

      const entreesUnites = Object.entries(t.unites || {});
      if (!entreesUnites.length) {
        lignes.push('(aucune troupe)');
        return lignes.join('\n');
      }

      entreesUnites.forEach(([n, v]) => lignes.push(`${n} : ${fmt(v)}`));

      if (t.stats && Object.keys(t.stats).length) {
        lignes.push('--');
        Object.entries(t.stats).forEach(([n, v]) => lignes.push(`${n} : ${fmt(v)}`));
      }

      return lignes.join('\n');
    }

    function copier(texte, onDone) {
      fzCopier(texte).then((ok) => { if (ok && typeof onDone === 'function') onDone(); });
    }

    function construireUi() {
      const table = trouverTableArmee();
      if (!table) return;

      const premiereCellule = table.querySelector('tr td[colspan]') || table.querySelector('tr td');
      if (!premiereCellule) return;

      fzInjecterThemeFenetres();
      premiereCellule.style.position = 'relative';

      const racine = document.createElement('div');
      racine.style.cssText = 'position:absolute;top:' + DECALAGE_BOUTON + 'px;right:0;z-index:99999;';

      const ouvrir = document.createElement('button');
      ouvrir.type = 'button';
      ouvrir.textContent = 'Exporter armée';

      const fond = document.createElement('div');
      fond.className = 'fz-fond';
      fond.hidden = true;

      const panneau = document.createElement('section');
      panneau.id = 'bao_exportArmee_panneau';
      panneau.className = 'fz-panneau fz-panneau-auto';
      panneau.hidden = true;
      panneau.style.maxWidth = '520px';

      const entete = document.createElement('div');
      entete.className = 'fz-entete';

      const titre = document.createElement('strong');
      titre.className = 'fz-titre';
      titre.textContent = 'Exporter armée';

      const btnFermer = document.createElement('button');
      btnFermer.type = 'button';
      btnFermer.className = 'fz-bouton fz-fermer';
      btnFermer.textContent = 'Fermer';

      entete.append(titre, btnFermer);

      const corps = document.createElement('div');
      corps.className = 'fz-corps';

      const zone = document.createElement('textarea');
      zone.readOnly = true;
      zone.className = 'fz-saisie';
      zone.style.minHeight = '230px';

      const actions = document.createElement('div');
      actions.className = 'fz-actions';
      actions.style.marginTop = '10px';
      actions.style.marginBottom = '0';

      const btnCopier = document.createElement('button');
      btnCopier.type = 'button';
      btnCopier.className = 'fz-bouton fz-bouton-primaire';
      btnCopier.textContent = 'Copier';

      actions.appendChild(btnCopier);
      corps.append(zone, actions);
      panneau.append(entete, corps);
      document.body.append(fond, panneau);

      const fermer = () => {
        fond.hidden = true;
        panneau.hidden = true;
      };

      const maj = async () => {
        const data = await extraire();
        if (!data) {
          zone.value = "Tableau de l'armée introuvable sur cette page.";
          return;
        }
        zone.value = enTexte(data);
      };

      btnCopier.addEventListener('click', () => {
        copier(zone.value, fermer);
      });
      btnFermer.addEventListener('click', fermer);
      fond.addEventListener('click', fermer);

      ouvrir.addEventListener('click', () => {
        const etaitFerme = panneau.hidden;
        fond.hidden = !etaitFerme;
        panneau.hidden = !etaitFerme;
        if (etaitFerme) {
          zone.value = 'Calcul en cours...';
          maj();
        }
      });

      racine.append(ouvrir);
      premiereCellule.appendChild(racine);
    }

  const observerBouton = () => {
    const btn = [...document.querySelectorAll('button')].find((b) => b.textContent.trim() === 'Exporter armée');
    if (btn && !btn.id) btn.id = 'bao_exportArmeeBtn';
  };
  construireUi();
  observerBouton();
});

/* ══════════════════════════════════════════════════════════════════════
   MODULE 8/10 · TRACEUR — Mouvements, vacances/bannis et suivi d'alliance
   ══════════════════════════════════════════════════════════════════════ */
lancer('TRACEUR', function () {
  'use strict';
  const MON_TAG = 'SFNL';
  const API = '/api/exports/';

  const el = (tag, style, text) => {
    const e = document.createElement(tag);
    e.style.cssText = style || '';
    if (text !== undefined) e.textContent = text;
    return e;
  };
  const json = async (url) => {
    const r = await fetch(url);
    if (!r.ok) throw new Error('HTTP ' + r.status);
    return r.json();
  };
  const toDate = (v) => new Date(Date.UTC(+v.slice(0, 4), v.slice(4, 6) - 1, +v.slice(6, 8), +v.slice(8, 10), +v.slice(10, 12)));
  const fmt = (n) => (n > 0 ? '+' : '') + n.toLocaleString('fr-FR');

  fzInjecterThemeFenetres();
  const fond = el('div');
  fond.className = 'fz-fond';
  fond.style.display = 'none';
  document.body.append(fond);

  const panneau = el('div');
  panneau.id = 'fzTraceur';
  panneau.className = 'fz-panneau';
  panneau.style.display = 'none';
  const corps = el('div');
  corps.className = 'fz-corps';
  const choix = el('select');
  [[1, '1 heure'], [6, '6 heures'], [24, '24 heures'], [72, '3 jours'], [168, '7 jours']]
    .forEach(([h, t]) => choix.add(new Option('Depuis ' + t, h)));
  const resultat = el('div');
  corps.append(choix, resultat);
  panneau.append(corps);
  document.body.append(panneau);

  const filtreAlli = el('select');
  [['guerre', 'SFNL + guerres'], ['sfnl', 'SFNL seule'], ['tous', 'Tout le serveur']]
    .forEach(([v, t]) => filtreAlli.add(new Option(t, v)));
  const filtreType = el('select');
  [['tout', 'Tout'], ['liens', 'Prises liées (cm²)'], ['forts', 'Prises liées (cm² + trophées)'], ['tdc', 'Tous mouvements tdc'], ['tro', 'Tous mouvements trophées'], ['alli', 'Changements d’alliance']]
    .forEach(([v, t]) => filtreType.add(new Option(t, v)));
  const recherche = el('input', 'width:100%;box-sizing:border-box;margin:4px 0');
  recherche.placeholder = 'Pseudo ou tag…';
  const filtreHeure = el('select');
  const filtreStatut = el('select', 'display:none');
  [['deux', 'Vacances et bannis'], ['vac', 'Vacances seules'], ['ban', 'Bannis seuls'], ['nouveaux', 'Nouveaux bannis (24 h)']]
    .forEach(([v, t]) => filtreStatut.add(new Option(t, v)));
  choix.after(filtreAlli, filtreType, filtreStatut, filtreHeure, recherche);

  let onglet = 'mouv';
  const lire = (cle, defaut) => { try { return localStorage.getItem('traceur:' + cle) || defaut; } catch (e) { return defaut; } };
  const garder = (cle, v) => { try { localStorage.setItem('traceur:' + cle, v); } catch (e) {} };
  const alli = { mouv: lire('mouv', 'guerre'), statut: lire('statut', 'tous') };
  filtreAlli.value = alli.mouv;
  const selAlli = el('select');
  const saisie = el('input', 'width:100%;min-height:40px;font-size:15px;box-sizing:border-box;margin:0 0 8px');
  saisie.placeholder = 'Écris le tag de l’alliance…';
  const selDe = el('select'), selA = el('select');
  recherche.before(saisie, selAlli, selDe, selA);
  let tagsConnus = [];
  const propositions = el('div', 'display:flex;flex-wrap:wrap;gap:6px;margin-bottom:8px');
  saisie.after(propositions);

  function listerAlliances(choisi) {
    selAlli.textContent = '';
    tagsConnus.forEach((t) => selAlli.add(new Option(t, t)));
    selAlli.value = tagsConnus.includes(choisi) ? choisi : MON_TAG;
  }
  function proposer() {
    const q = saisie.value.trim().toLowerCase();
    propositions.textContent = '';
    if (!q) return;
    const debut = (t) => (t.toLowerCase().startsWith(q) ? 0 : 1);
    tagsConnus.filter((t) => t.toLowerCase().includes(q))
      .sort((a, b) => debut(a) - debut(b)).slice(0, 8)
      .forEach((t) => {
        const b = el('button', 'padding:8px 12px;font-size:14px', t);
        b.type = 'button';
        b.className = 'fz-bouton';
        b.onclick = () => {
          selAlli.value = t;
          garder('alliance', t);
          saisie.value = '';
          propositions.textContent = '';
          saisie.blur();
          rafraichir();
        };
        propositions.append(b);
      });
    if (!propositions.children.length) propositions.textContent = tagsConnus.length ? 'Aucune alliance avec ce nom.' : 'Chargement des alliances…';
  }
  saisie.oninput = proposer;
  selDe.onchange = selA.onchange = () => rafraichir();
  const barre = el('div', 'display:flex;flex-wrap:wrap;gap:6px;margin-bottom:10px');
  const onglets = [['mouv', 'Mouvements'], ['statut', 'Vacances / bannis'], ['alliance', 'Alliance']].map(([id, titre]) => {
    const b = el('button', '', titre);
    b.type = 'button';
    b.onclick = () => {
      if (id === onglet) return;
      onglet = id;
      if (alli[id]) filtreAlli.value = alli[id];
      majOnglet();
      rafraichir();
    };
    barre.append(b);
    return { id, b };
  });
  const filtresBox = el('div');
  filtresBox.className = 'fz-traceur-filtres';
  choix.before(barre, filtresBox);
  filtresBox.append(choix, filtreAlli, filtreType, filtreStatut, filtreHeure, selAlli, selDe, selA);
  function majOnglet() {
    onglets.forEach((o) => {
      o.b.style.cssText = 'flex:1 1 110px;padding:8px 6px';
      o.b.className = 'fz-bouton' + (o.id === onglet ? ' actif' : '');
    });
    const statut = onglet === 'statut';
    const nouveaux = statut && filtreStatut.value === 'nouveaux';
    filtreType.style.display = statut ? 'none' : '';
    filtreStatut.style.display = statut ? '' : 'none';
    choix.style.display = filtreHeure.style.display = nouveaux ? 'none' : '';
    const suivi = onglet === 'alliance';
    selAlli.style.display = 'none';
    saisie.style.display = propositions.style.display = selDe.style.display = selA.style.display = suivi ? '' : 'none';
    recherche.style.display = suivi ? 'none' : '';
    filtreAlli.style.display = suivi ? 'none' : '';
    if (suivi) choix.style.display = filtreType.style.display = filtreStatut.style.display = filtreHeure.style.display = 'none';
    filtresBox.style.display = 'grid';
  }
  recherche.style.minHeight = '40px';
  recherche.style.fontSize = '15px';
  majOnglet();
  function rafraichir() {
    majOnglet();
    if (onglet === 'alliance') suiviAlliance();
    else if (onglet === 'statut' && filtreStatut.value === 'nouveaux') nouveauxBannis();
    else if (intervalles.length) afficher();
    else charger();
  }

  async function suiviAlliance() {
    const moi = ++tour;
    resultat.textContent = 'Chargement…';
    try {
      const liste = (await json(API)).players;
      const actuels = await joueurs(liste[0]);
      if (moi !== tour) return;
      tagsConnus = [...new Set([...actuels.values()].map((j) => j.alliance).filter(Boolean))].sort((a, b) => a.localeCompare(b));
      listerAlliances(selAlli.value || lire('alliance', MON_TAG));
      const choisi = selAlli.value;
      proposer();

      const remplir = (sel, titre, defaut) => {
        const garde = sel.options.length ? sel.value : defaut;
        sel.textContent = '';
        liste.forEach((v) => sel.add(new Option(titre + heure(v), v)));
        sel.value = liste.includes(garde) ? garde : defaut;
      };
      const hier = liste.find((v) => toDate(v) <= toDate(liste[0]) - 86400000) || liste[liste.length - 1];
      remplir(selDe, 'Du ', hier);
      remplir(selA, 'Au ', liste[0]);
      const [de, fin] = [selDe.value, selA.value].sort();

      const membres = (m) => [...m.values()].filter((j) => j.alliance === choisi);
      const total = (m) => membres(m).reduce((n, j) => n + j.field, 0);
      const nombre = (n) => n.toLocaleString('fr-FR');
      const [avant, apres] = await Promise.all([joueurs(de), joueurs(fin)]);

      let versions = liste.filter((v) => v >= de && v <= fin);
      const parHeure = versions.length <= 50;
      if (!parHeure) {
        const jours = new Map();
        versions.forEach((v) => { if (!jours.has(v.slice(0, 8))) jours.set(v.slice(0, 8), v); });
        versions = [...new Set([...jours.values(), de])];
      }
      const totaux = [];
      for (let i = 0; i < versions.length; i++) {
        if (moi !== tour) return;
        resultat.textContent = 'Chargement ' + (i + 1) + '/' + versions.length + '…';
        totaux.push({ v: versions[i], t: total(await joueurs(versions[i])) });
      }
      if (moi !== tour) return;

      resultat.textContent = '';
      const alors = total(avant), ensuite = total(apres);
      resultat.append(
        el('p', 'font-size:18px;font-weight:bold', '[' + choisi + '] : ' + nombre(ensuite) + ' cm² (' + membres(apres).length + ' membres)'),
        ligne('Le ' + heure(de) + ' : ' + nombre(alors) + ' cm²'),
        ligne('Le ' + heure(fin) + ' : ' + nombre(ensuite) + ' cm²'),
        ligne('Évolution : ', chiffre(ensuite - alors)));

      resultat.append(el('h4', 'margin:14px 0 4px', parHeure ? 'Heure par heure' : 'Jour par jour'));
      totaux.forEach((x, i) => {
        const precedent = totaux[i + 1];
        resultat.append(ligne(heure(x.v) + ' : ' + nombre(x.t) + ' cm² ', ...(precedent ? [chiffre(x.t - precedent.t)] : [])));
      });

      resultat.append(el('h4', 'margin:14px 0 4px', 'Membres'));
      const ids = new Set([...membres(apres), ...membres(avant)].map((j) => j.id));
      [...ids].map((id) => ({ j: apres.get(id), a: avant.get(id) }))
        .sort((x, y) => (y.j ? y.j.field : 0) - (x.j ? x.j.field : 0))
        .forEach(({ j, a }) => {
          const present = j && j.alliance === choisi, etait = a && a.alliance === choisi;
          const d = el('div', 'border-top:1px solid #ddc;padding:4px 0');
          d.append(nom({ j: j || a }), !etait ? ' · arrivé' : !present ? ' · parti' : '');
          d.append(el('br'), (a ? nombre(a.field) : '?') + ' → ' + (j ? nombre(j.field) : '?') + ' cm² ');
          if (a && j) d.append(chiffre(j.field - a.field));
          resultat.append(d);
        });
    } catch (e) {
      resultat.textContent = 'Erreur : ' + e.message;
    }
  }

  async function nouveauxBannis() {
    const moi = ++tour;
    resultat.textContent = 'Chargement…';
    try {
      const liste = (await json(API)).players;
      const cible = toDate(liste[0]) - 24 * 3600000;
      const ancienne = liste.find((v) => toDate(v) <= cible) || liste[liste.length - 1];
      const [avant, apres] = await Promise.all([joueurs(ancienne), joueurs(liste[0])]);
      if (moi !== tour) return;
      const jours = new Map();
      liste.filter((v) => v < ancienne).forEach((v) => { if (!jours.has(v.slice(0, 8))) jours.set(v.slice(0, 8), v); });
      const avantLimite = liste.filter((v) => v < ancienne).slice(0, 2);
      const anciens = [...new Set([...avantLimite, ...[...jours.values()].slice(0, 14)])];
      const dejaBannis = new Set();
      for (let i = 0; i < anciens.length; i++) {
        resultat.textContent = 'Historique ' + (i + 1) + '/' + anciens.length + '…';
        (await joueurs(anciens[i])).forEach((j) => { if (j.isBanned) dejaBannis.add(j.id); });
        if (moi !== tour) return;
      }
      const q = recherche.value.trim().toLowerCase();
      const bannis = [...apres.values()].filter((j) => {
        const a = avant.get(j.id);
        return j.isBanned && a && a.isBanned === false && !dejaBannis.has(j.id) &&
          (filtreAlli.value === 'tous' || (filtreAlli.value === 'sfnl' ? j.alliance === MON_TAG : suivies.has(j.alliance))) &&
          (!q || [j.pseudo, j.alliance].some((t) => (t || '').toLowerCase().includes(q)));
      }).sort((x, y) => y.field - x.field);
      resultat.textContent = '';
      resultat.append(el('p', 'font-weight:bold', bannis.length + ' nouveau(x) banni(s) depuis le ' + heure(ancienne)));
      const total = (m) => [...m.values()].filter((j) => j.isBanned).length;
      resultat.append(el('p', 'color:#777', 'Contrôle : ' + total(avant) + ' bannis le ' + heure(ancienne) + ', ' + total(apres) + ' le ' + heure(liste[0])));
      if (bannis.length > 150) resultat.append(el('p', 'color:#777', '150 premiers affichés : écris un pseudo pour trouver les autres.'));
      bannis.slice(0, 150).forEach((j) => {
        resultat.append(ligne(nom({ j }), ' · tdc ' + j.field.toLocaleString('fr-FR') + ' cm²'));
        if (q) resultat.append(avantApres({ j, a: avant.get(j.id) }));
      });
    } catch (e) {
      resultat.textContent = 'Erreur : ' + e.message;
    }
  }

  const cache = new Map();
  async function joueurs(v) {
    if (!cache.has(v)) cache.set(v, new Map((await json(API + 'players/?version=' + v)).map((j) => [j.id, j])));
    return cache.get(v);
  }

  function associer(mouvements) {
    const relier = (p, g, fort) => { p.lien = g; g.lien = p; p.fort = g.fort = fort; };
    const pertes = mouvements.filter((m) => m.tdc < 0);
    const miroir = (p, g) => g.tdc === -p.tdc && p.tro !== 0 && g.tro === -p.tro;
    pertes.forEach((p) => {
      const g = mouvements.filter((m) => miroir(p, m));
      if (g.length === 1 && pertes.filter((x) => miroir(x, g[0])).length === 1) relier(p, g[0], true);
    });
    pertes.filter((p) => !p.lien).forEach((p) => {
      const g = mouvements.filter((m) => !m.lien && m.tdc === -p.tdc);
      if (g.length === 1 && pertes.filter((x) => !x.lien && x.tdc === p.tdc).length === 1) relier(p, g[0], false);
    });
  }

  let intervalles = [], suivies = new Set(), tour = 0;

  async function charger() {
    const moi = ++tour;
    intervalles = [];
    resultat.textContent = 'Chargement…';
    try {
      const [versions, alliances] = await Promise.all([json(API), json(API + 'alliances/')]);
      const liste = versions.players;
      if (!liste.length) throw new Error('aucun export disponible');
      const cible = toDate(liste[0]) - choix.value * 3600000;
      let fin = liste.findIndex((v) => toDate(v) <= cible);
      if (fin < 0) fin = liste.length - 1;
      const periode = liste.slice(0, fin + 1).reverse();

      suivies = new Set([MON_TAG]);
      alliances.forEach((x) => {
        if (x.tag === MON_TAG) x.diplomacy.wars.forEach((t) => suivies.add(t));
        else if (x.diplomacy.wars.includes(MON_TAG)) suivies.add(x.tag);
      });

      const trouves = [];
      let avant = await joueurs(periode[0]);
      for (let i = 1; i < periode.length; i++) {
        if (moi !== tour) return;
        resultat.textContent = 'Chargement ' + i + '/' + (periode.length - 1) + '…';
        const apres = await joueurs(periode[i]);
        const mouvements = [];
        apres.forEach((j) => {
          const a = avant.get(j.id);
          if (!a) return;
          const tdc = j.field - a.field, tro = j.trophyScore - a.trophyScore;
          if (tdc || tro || j.alliance !== a.alliance || j.onHoliday !== a.onHoliday || j.isBanned !== a.isBanned) mouvements.push({ j, a, tdc, tro });
        });
        associer(mouvements);
        trouves.unshift({ de: periode[i - 1], a: periode[i], mouvements });
        avant = apres;
      }
      if (moi !== tour) return;
      intervalles = trouves;
      filtreHeure.textContent = '';
      filtreHeure.add(new Option('Toutes les heures', ''));
      trouves.forEach((it) => filtreHeure.add(new Option(heure(it.de) + ' → ' + heure(it.a), it.a)));
      afficher();
    } catch (e) {
      resultat.textContent = 'Erreur : ' + e.message;
    }
  }

  const nom = (m) => {
    const l = el('a', 'font-weight:bold;text-decoration:underline', m.j.pseudo);
    l.href = '/Membre.php?Pseudo=' + encodeURIComponent(m.j.pseudo);
    const s = el('span');
    s.append(l, ' [' + (m.j.alliance || '—') + ']');
    return s;
  };
  const heure = (v) => toDate(v).toLocaleString('fr-FR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });

  const statuts = (m) => [
    filtreStatut.value !== 'ban' && m.j.onHoliday !== m.a.onHoliday && (m.j.onHoliday ? 'part en vacances' : 'revient de vacances'),
    filtreStatut.value !== 'vac' && m.j.isBanned !== m.a.isBanned && (m.j.isBanned ? 'banni' : 'débanni')
  ].filter(Boolean);
  const tro = (m) => (m.tro ? ' · ' + fmt(m.tro) + ' tro.' : '');
  const ligne = (...contenu) => { const d = el('div'); d.append(...contenu); return d; };
  const chiffre = (n) => el('b', 'color:' + (n < 0 ? '#b00' : '#070'), fmt(n) + ' cm²');

  const colorer = (liste) => {
    const s = el('span');
    liste.forEach((t, i) => {
      const couleur = t === 'part en vacances' ? '#070' : t === 'revient de vacances' ? '#b00' : '#222';
      s.append(i ? ', ' : '', el('span', 'font-weight:bold;color:' + couleur, t));
    });
    return s;
  };
  const avantApres = (m) => ligne(m.j.pseudo + ' : tdc ' + m.a.field.toLocaleString('fr-FR') + ' → ' + m.j.field.toLocaleString('fr-FR') + ' cm²');

  function depliable(bloc, joueursConcernes, ouvert) {
    const detail = el('div', 'margin-top:6px;padding:6px 8px;background:#fff4d9;border:1px solid #b89a5e;border-radius:8px');
    joueursConcernes.forEach((m) => {
      detail.append(avantApres(m));
      if (m.tro) detail.append(ligne(m.j.pseudo + ' : trophées ' + m.a.trophyScore + ' → ' + m.j.trophyScore));
    });
    detail.style.display = ouvert ? '' : 'none';
    const fleche = el('span', 'float:right;color:#88602c;padding-left:8px', ouvert ? '▲' : '▼');
    bloc.prepend(fleche);
    bloc.append(detail);
    bloc.style.cursor = 'pointer';
    bloc.onclick = (e) => {
      if (e.target.closest('a')) return;
      const ferme = detail.style.display === 'none';
      detail.style.display = ferme ? '' : 'none';
      fleche.textContent = ferme ? '▲' : '▼';
    };
  }

  function afficher() {
    majOnglet();
    if (onglet === 'alliance') return;
    if (onglet === 'statut' && filtreStatut.value === 'nouveaux') { nouveauxBannis(); return; }
    resultat.textContent = '';
    const q = recherche.value.trim().toLowerCase(), type = onglet === 'statut' ? 'statut' : filtreType.value;
    const concerne = (m) => filtreAlli.value === 'tous' ||
      [m.j.alliance, m.a.alliance].some((t) => (filtreAlli.value === 'sfnl' ? t === MON_TAG : suivies.has(t)));
    const exact = !!q && intervalles.some((it) => it.mouvements.some((m) => m.j.pseudo.toLowerCase() === q));
    const cherche = (m) => !q || (exact ? m.j.pseudo.toLowerCase() === q : [m.j.pseudo, m.j.alliance, m.a.alliance].some((t) => (t || '').toLowerCase().includes(q)));
    const voulu = (m) => type === 'tout' || (type === 'liens' && m.lien) || (type === 'forts' && m.fort) || (type === 'tdc' && m.tdc) ||
      (type === 'tro' && m.tro) || (type === 'alli' && m.j.alliance !== m.a.alliance) ||
      (type === 'statut' && statuts(m).length);
    let total = 0;
    const bilan = new Map();

    for (const it of intervalles) {
      if (filtreHeure.value && it.a !== filtreHeure.value) continue;
      const vus = new Set(), blocs = [];
      for (const m of [...it.mouvements].sort((x, y) => Math.abs(y.tdc) - Math.abs(x.tdc))) {
        if (vus.has(m)) continue;
        const paire = m.lien ? [m, m.lien] : [m];
        if (!voulu(m) || !paire.some(concerne) || !paire.some(cherche)) continue;
        paire.forEach((x) => vus.add(x));
        const bloc = el('div', 'border-top:1px solid #ddc;padding:6px 0;line-height:1.5');
        if (type === 'statut') {
          bloc.append(
            ligne(nom(m), ' : ', colorer(statuts(m))),
            ligne('tdc : ' + m.j.field.toLocaleString('fr-FR') + ' cm²'));
        } else if (type === 'alli') {
          bloc.append(ligne(nom(m), ' : ' + (m.a.alliance || '—') + ' → ' + (m.j.alliance || '—')));
        } else if (m.lien) {
          const [g, p] = m.tdc > 0 ? [m, m.lien] : [m.lien, m];
          if (q) {
            const gMatch = (g.j.pseudo || '').toLowerCase().includes(q);
            const pMatch = (p.j.pseudo || '').toLowerCase().includes(q);
            if (gMatch !== pMatch) {
              const tag = (gMatch ? p.j.alliance : g.j.alliance) || 'Sans alliance';
              const s = bilan.get(tag) || { pris: 0, perdu: 0, tro: 0 };
              if (gMatch) s.pris += g.tdc;
              else s.perdu += g.tdc;
              s.tro += gMatch ? g.tro : -g.tro;
              bilan.set(tag, s);
            }
          }
          bloc.append(
            ligne(nom(g), ' prend à ', nom(p)),
            ligne(chiffre(g.tdc), tro(g), el('span', 'color:#777', m.fort ? ' · cm² + trophées' : ' · cm² seuls')));
        } else {
          bloc.append(ligne(nom(m), ' ', ...(m.tdc ? [chiffre(m.tdc)] : []), tro(m)));
          const infos = statuts(m);
          if (m.j.alliance !== m.a.alliance) infos.push((m.a.alliance || '—') + ' → ' + (m.j.alliance || '—'));
          if (infos.length) bloc.append(ligne(colorer(infos)));
        }
        depliable(bloc, paire, !!q);
        if (total < 150) blocs.push(bloc);
        total++;
      }
      if (blocs.length) resultat.append(el('h4', 'margin:14px 0 4px;padding:5px 8px', heure(it.de) + ' → ' + toDate(it.a).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })), ...blocs);
    }
    if (bilan.size) {
      const encart = el('div', 'margin:10px 0;background:var(--fz-gradient-carte);border:1px solid var(--fz-bordure);border-radius:var(--fz-rayon-carte);box-shadow:var(--fz-ombre-relief);padding:8px 10px;line-height:1.5');
      encart.append(el('div', 'font-weight:bold;margin-bottom:4px', 'Bilan prises liées par alliance'));
      let totPris = 0, totPerdu = 0, totTro = 0;
      [...bilan.entries()].sort((a, b) => (b[1].pris + b[1].perdu) - (a[1].pris + a[1].perdu)).forEach(([tag, s]) => {
        totPris += s.pris; totPerdu += s.perdu; totTro += s.tro;
        const net = s.pris - s.perdu;
        encart.append(ligne(
          el('b', '', '[' + tag + ']'),
          ' · pris : ', chiffre(s.pris),
          ' · perdu : ', chiffre(-s.perdu),
          ' · bilan : ', chiffre(net),
          s.tro ? ' · ' + fmt(s.tro) + ' tro.' : ''
        ));
      });
      if (bilan.size > 1) {
        const d = el('div', 'border-top:1px solid #88602c;margin-top:4px;padding-top:4px');
        d.append(
          el('b', '', 'Total'),
          ' · pris : ', chiffre(totPris),
          ' · perdu : ', chiffre(-totPerdu),
          ' · bilan : ', chiffre(totPris - totPerdu),
          totTro ? ' · ' + fmt(totTro) + ' tro.' : ''
        );
        encart.append(d);
      }
      resultat.prepend(encart);
    }
    if (!total) resultat.textContent = 'Aucun mouvement avec ces filtres.';
    if (total > 150) resultat.append(el('p', 'font-weight:bold', '150 résultats affichés sur ' + total + ' : écris un pseudo ou affine les filtres.'));
  }

  filtreAlli.onchange = () => {
    alli[onglet] = filtreAlli.value;
    garder(onglet, filtreAlli.value);
    rafraichir();
  };
  filtreType.onchange = filtreHeure.onchange = () => { if (intervalles.length) afficher(); };
  filtreStatut.onchange = rafraichir;

  const enTexte = (noeud) => [...noeud.children].filter((e) => e.style.display !== 'none' && !/^[▲▼]$/.test(e.textContent)).map((e) => {
    if ([...e.children].some((c) => c.tagName === 'DIV')) return enTexte(e) + '\n';
    return (e.tagName === 'H4' ? '\n' : '') + [...e.childNodes].map((c) => (c.nodeName === 'BR' ? '\n' : c.textContent)).join('');
  }).join('\n');
  const copier = el('button', 'width:100%;min-height:40px;font-size:15px;margin:8px 0', 'Copier les résultats');
  copier.type = 'button';
  copier.className = 'fz-bouton';
  copier.onclick = () => {
    const filtres = [{ mouv: 'Mouvements', statut: 'Vacances / bannis', alliance: 'Alliance' }[onglet]].concat(
      [choix, filtreAlli, filtreType, filtreStatut, filtreHeure, selAlli, selDe, selA]
        .filter((f) => f.style.display !== 'none' && f.selectedIndex >= 0)
        .map((f) => f.options[f.selectedIndex].text));
    if (recherche.value.trim()) filtres.push('Recherche : ' + recherche.value.trim());
    const zone = el('textarea', 'position:fixed;top:0;left:0;opacity:0;font-size:16px');
    zone.value = filtres.join(' | ') + '\n\n' + enTexte(resultat).replace(/\n{3,}/g, '\n\n').trim();
    zone.readOnly = true;
    document.body.append(zone);
    zone.focus();
    zone.setSelectionRange(0, zone.value.length);
    const ok = document.execCommand('copy');
    zone.remove();
    copier.textContent = ok ? 'Copié ✓' : 'Copie impossible';
    setTimeout(() => { copier.textContent = 'Copier les résultats'; }, 2000);
  };
  resultat.before(copier);

  function placer() {
    const bandeau = document.getElementById('menu_horizontal');
    const rawHaut = bandeau ? Math.max(0, bandeau.getBoundingClientRect().bottom) : 0;
    const mobile = window.innerWidth <= 650;
    const haut = mobile ? 6 : Math.max(8, Math.min(rawHaut > 0 ? rawHaut + 6 : 12, Math.round(window.innerHeight * 0.22)));
    Object.assign(panneau.style, {
      top: haut + 'px',
      bottom: mobile ? '6px' : '10px',
      height: 'auto',
      maxHeight: 'none'
    });
  }

  const suggestions = el('div', 'display:flex;flex-wrap:wrap;gap:6px;margin-bottom:8px');
  recherche.after(suggestions);
  function proposerJoueurs() {
    suggestions.textContent = '';
    const q = recherche.value.trim().toLowerCase();
    const derniere = [...cache.keys()].sort().pop();
    if (!q || !derniere || onglet === 'alliance') return;
    const debut = (j) => (j.pseudo.toLowerCase().startsWith(q) ? 0 : 1);
    [...cache.get(derniere).values()]
      .filter((j) => j.pseudo.toLowerCase().includes(q))
      .sort((a, b) => debut(a) - debut(b) || a.pseudo.localeCompare(b.pseudo)).slice(0, 8)
      .forEach((j) => {
        const b = el('button', 'padding:8px 12px;font-size:14px', j.pseudo);
        b.type = 'button';
        b.className = 'fz-bouton';
        b.onclick = () => {
          recherche.value = j.pseudo;
          suggestions.textContent = '';
          recherche.blur();
          rafraichir();
        };
        suggestions.append(b);
      });
  }
  onglets.forEach((o) => o.b.addEventListener('click', proposerJoueurs));

  const differer = (f) => { let t; return () => { clearTimeout(t); t = setTimeout(f, 400); }; };
  recherche.oninput = differer(() => { proposerJoueurs(); if (intervalles.length) afficher(); });

  function fermerTraceur() {
    panneau.style.display = 'none';
    fond.style.display = 'none';
  }
  function basculer() {
    const ouvrir = panneau.style.display === 'none';
    fond.style.display = ouvrir ? 'block' : 'none';
    panneau.style.display = ouvrir ? 'flex' : 'none';
    if (ouvrir) { placer(); intervalles = []; rafraichir(); }
  }
  fond.onclick = fermerTraceur;
  choix.onchange = charger;


  const style = el('style');
  style.textContent = `
    #fzTraceur { max-width: 720px; }
    #fzTraceur .fz-traceur-filtres {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 8px;
      margin-bottom: 8px;
    }
    #fzTraceur .fz-traceur-filtres > select {
      width: 100%;
      min-width: 0;
      height: 40px;
      font-size: 14px;
    }
    #fzTraceur h4 {
      background: var(--fz-gradient-titre);
      border: 1px solid var(--fz-bordure);
      border-radius: var(--fz-rayon-carte);
      box-shadow: var(--fz-ombre-relief);
      color: var(--fz-texte);
    }
    #fzTraceur a { color: var(--fz-texte); }
    @media (max-width: 480px) {
      #fzTraceur .fz-traceur-filtres { grid-template-columns: 1fr; }
    }
  `;
  document.head.append(style);
  const entete = el('div');
  entete.className = 'fz-entete';
  const titre = el('strong', '', 'Traceur');
  titre.className = 'fz-titre';
  const fermer = el('button', '', 'Fermer');
  fermer.type = 'button';
  fermer.className = 'fz-bouton fz-fermer';
  fermer.onclick = fermerTraceur;
  entete.append(titre, fermer);
  panneau.prepend(entete);
  const versProfiler = el('button', 'flex:1;padding:8px 6px', 'Profiler');
  versProfiler.type = 'button';
  versProfiler.className = 'fz-bouton';
  const ongletTraceur = el('button', 'flex:1;padding:8px 6px', 'Traceur');
  ongletTraceur.type = 'button';
  ongletTraceur.className = 'fz-bouton actif';
  const onglesEspionnage = el('div', 'display:flex;gap:6px;margin-bottom:10px');
  onglesEspionnage.append(ongletTraceur, versProfiler);
  corps.prepend(onglesEspionnage);
  versProfiler.onclick = () => {
    fermerTraceur();
    ESPIONNAGE.profiler.ouvrir();
  };
  ESPIONNAGE.traceur = {
    ouvrir: () => { if (panneau.style.display === 'none') basculer(); },
    fermer: fermerTraceur,
    majOnglets: () => { versProfiler.style.display = ESPIONNAGE.profiler ? '' : 'none'; }
  };
}); // fin MODULE 8 · TRACEUR

/* ════════════════════════════════════════════════════════════════════════════
   MODULE 9/10 · PONTE — Décompte et fin des pontes
   ════════════════════════════════════════════════════════════════════════════ */
lancer('PONTE', function () {
    "use strict";
    if (window.top !== window.self) return;
    const pseudo = document.querySelector("#pseudo")?.textContent.trim();
    if (!pseudo) return;
    const CLE = "fz_ponte_fin:" + pseudo;
    const lire = () => { try { return Number(localStorage.getItem(CLE)) || 0; } catch (e) { return 0; } };
    const ecrire = (v) => { try { localStorage.setItem(CLE, String(v)); } catch (e) {} };

    // Sur la page de la Reine : on retient la fin du compte à rebours le plus long.
    if (location.pathname.toLowerCase().endsWith("/reine.php")) FZ_PONTE.releverDepuis(document, pseudo);

    let boite = null;
    // Colle le message juste sous le menu du haut, sans décaler la page.
    function placer() {
        const menu = document.getElementById("menu_horizontal");
        const bas = menu ? menu.getBoundingClientRect().bottom + window.scrollY : 80;
        boite.style.top = (bas + 3) + "px";
    }
    function duree(ms) {
        const t = Math.ceil(ms / 1000);
        const h = Math.floor(t / 3600), m = Math.floor(t / 60) % 60, sec = t % 60;
        return (h ? h + " h " : "") + String(m).padStart(2, "0") + " min " + String(sec).padStart(2, "0") + " s";
    }
    function verifier() {
        const fin = lire();
        const reste = fin - Date.now();
        // Rien à afficher sans ponte connue, ou s’il reste 48 h ou plus.
        if (!fin || reste >= 48 * 3600 * 1000) { boite?.remove(); boite = null; return; }
        const finie = reste <= 0;
        if (!boite) {
            boite = document.createElement("div");
            boite.style.cssText = "position:absolute;left:50%;transform:translateX(-50%);width:max-content;max-width:65vw;padding:1px 7px;font-size:10.5px;line-height:15px;font-weight:bold;text-align:center;color:#fff;border-radius:8px;z-index:9999;";
            const lien = document.createElement("a");
            lien.href = "/Reine.php";
            lien.style.color = "#fff";
            const fermer = document.createElement("button");
            fermer.type = "button";
            fermer.textContent = "✕";
            fermer.style.cssText = "margin-left:6px;cursor:pointer;font-size:10px;padding:0 5px;line-height:14px;";
            fermer.onclick = () => { ecrire(0); verifier(); };
            boite.append(lien, fermer);
            document.body.appendChild(boite);
        }
        boite.firstChild.textContent = finie ? "🥚 Pontes finies ! Relancer" : "🥚 Fin des pontes dans " + duree(reste);
        boite.lastChild.style.display = finie ? "" : "none";
        boite.style.background = finie ? "#b3261e" : "#4a4d3c";
        placer();
    }
    verifier();
    setInterval(verifier, 1000);
}); // fin MODULE PONTE

/* ══════════════════════════════════════════════════════════════════════
   MODULE INSPECTEUR — Infos de page à envoyer pour créer ou corriger un script
   ══════════════════════════════════════════════════════════════════════ */
lancer('INSPECTEUR', function () {
    'use strict';

    const CLE_STOCKAGE = 'fz-inspecteur-v5';
    const DELAI_AUTO_MS = 2500;
    const MAX_ENVOIS = 25;

    let modeSelectionHtml = false;
    let selectionFigee = false; // après un clic, le survol ne change plus la zone
    let cibleActive = null;
    let dernierSurvol = null;
    let observer = null;
    let timerMutation = null;
    let historiqueEnvois = [];
    try { historiqueEnvois = JSON.parse(sessionStorage.getItem('fz-inspecteur-envois')) || []; } catch (e) {}

    const nettoyerTexte = (t) => String(t || '').replace(/\s+/g, ' ').trim();
    const tronquer = (t, max = 65) => {
        const s = nettoyerTexte(t);
        return s.length > max ? s.slice(0, max - 1) + '…' : s;
    };

    const estInspecteur = (el) =>
        Boolean(el && (el.dataset?.fzInspecteur === '1' || el.closest?.('[data-fz-inspecteur="1"]')));

    const estElementExterne = (el) => {
        if (!el || estInspecteur(el)) return false;
        const id = el.id || '';
        const cls = typeof el.className === 'string' ? el.className : '';
        return (
            /^fz[_-]/i.test(id) ||
            /\bfz[_-][a-z0-9_-]+/i.test(cls) ||
            Boolean(el.dataset?.fzOutil) ||
            Boolean(el.dataset?.greazz)
        );
    };

    function enregistrerEnvoi(type, details) {
        const heure = new Date().toTimeString().slice(0, 8);
        historiqueEnvois.unshift(`[${heure}] ${type} -> ${tronquer(details, 110)}`);
        if (historiqueEnvois.length > MAX_ENVOIS) {
            historiqueEnvois.length = MAX_ENVOIS;
        }
        try { sessionStorage.setItem('fz-inspecteur-envois', JSON.stringify(historiqueEnvois.map(masquer))); } catch (e) {}
    }

    function activerTraceEnvois() {
        const origFetch = window.fetch;
        if (typeof origFetch === 'function' && !origFetch.__fzTrace) {
            window.fetch = async function (...args) {
                const url = typeof args[0] === 'string' ? args[0] : (args[0]?.url || '');
                const opts = args[1] || {};
                const body = typeof opts.body === 'string' ? opts.body : '';
                if (url || body) {
                    const urlClean = url.replace(/([?&;])jt=[^&"'#\s]+/g, '$1jt=XXX');
                    const bodyClean = body.replace(/(jt=)[^&"'#\s]+/g, '$1XXX');
                    enregistrerEnvoi('fetch', `${(opts.method || 'GET').toUpperCase()} ${urlClean}${bodyClean ? ' | ' + bodyClean : ''}`);
                }
                return origFetch.apply(this, args);
            };
            window.fetch.__fzTrace = true;
        }

        const ouvrirXhr = XMLHttpRequest.prototype.open, envoyerXhr = XMLHttpRequest.prototype.send;
        XMLHttpRequest.prototype.open = function (methode, url) {
            this.__fz = `${methode} ${url}`;
            return ouvrirXhr.apply(this, arguments);
        };
        XMLHttpRequest.prototype.send = function (corps) {
            enregistrerEnvoi('xhr', masquer(`${this.__fz}${typeof corps === 'string' ? ' | ' + corps : ''}`));
            return envoyerXhr.apply(this, arguments);
        };

        document.addEventListener('submit', (e) => {
            const f = e.target;
            if (!f || estInspecteur(f)) return;
            const action = (f.getAttribute('action') || location.pathname).split('?')[0];
            const methode = (f.getAttribute('method') || 'GET').toUpperCase();
            const champs = f instanceof HTMLFormElement
                ? [...new FormData(f).entries()]
                    .map(([k, v]) => `${k}=${k === 'jt' ? 'XXX' : tronquer(String(v), 20)}`)
                    .join('&')
                : '';
            enregistrerEnvoi('submit', `${methode} ${action}${champs ? ' (' + champs + ')' : ''}`);
        }, true);

        document.addEventListener('click', (e) => {
            const cible = e.target?.closest?.(
                'button, input[type="submit"], input[type="button"], a[onclick], [id*="flood" i], [id*="transfer" i], [name*="ChoixArmee"], [name*="Transferer"]'
            );
            if (!cible || estInspecteur(cible)) return;
            const label = nettoyerTexte(cible.value || cible.textContent || cible.id || cible.getAttribute('name') || '');
            const onclick = cible.getAttribute('onclick') || '';
            enregistrerEnvoi('clic', `${label || '(bouton)'}${onclick ? ' [onclick: ' + tronquer(onclick, 45) + ']' : ''}`);
        }, true);
    }

    function extraireAttributsUtiles(el) {
        const parts = [];
        const onclick = el.getAttribute('onclick');
        if (onclick) parts.push(`onclick="${tronquer(onclick, 45)}"`);

        const onchange = el.getAttribute('onchange');
        if (onchange) parts.push(`onchange="${tronquer(onchange, 35)}"`);

        const dataAttrs = [...(el.attributes || [])]
            .filter((a) => a.name.startsWith('data-') && a.name !== 'data-fz-inspecteur')
            .slice(0, 3)
            .map((a) => `${a.name}="${tronquer(a.value, 25)}"`);

        return [...parts, ...dataAttrs].join(' ');
    }

    function decrireElement(el) {
        const tag = el.tagName.toLowerCase();
        const id = el.id ? '#' + el.id : '';
        const name = el.getAttribute('name') ? `[name="${el.getAttribute('name')}"]` : '';
        const classes = [...(el.classList || [])].slice(0, 3).map((c) => '.' + c).join('');
        const cache = el.getClientRects().length === 0 ? ' (caché)' : '';
        const attrs = extraireAttributsUtiles(el);
        return `${tag}${id}${name}${classes}${cache}${attrs ? ' ' + attrs : ''}`;
    }

    function compresserDoublons(liste, limite = 35) {
        const compteurs = new Map();
        for (const item of liste) {
            if (!item) continue;
            compteurs.set(item, (compteurs.get(item) || 0) + 1);
        }
        return [...compteurs.entries()]
            .slice(0, limite)
            .map(([item, count]) => (count > 1 ? `${item} [x${count}]` : item));
    }

    function listerElements(selecteur, formateur, limite = 35) {
        const elements = [...document.querySelectorAll(selecteur)]
            .filter((el) => !estInspecteur(el))
            .map(formateur)
            .filter(Boolean);
        return compresserDoublons(elements, limite);
    }

    function lireStockage() {
        try {
            return JSON.parse(localStorage.getItem(CLE_STOCKAGE)) || {};
        } catch (e) {
            return {};
        }
    }

    function ecrireStockage(data) {
        try {
            localStorage.setItem(CLE_STOCKAGE, JSON.stringify(data));
        } catch (e) {}
    }

    function clePageCourante() {
        const params = [...new URLSearchParams(location.search).keys()].join(',');
        return location.pathname + (params ? '?' + params : '');
    }

    function analyserPageCourante() {
        const titres = listerElements('h1,h2,h3,h4,legend', (el) => tronquer(el.textContent, 65), 20);

        const boutons = listerElements(
            'button,input[type=button],input[type=submit],input[type=reset],[role=button]',
            (el) => {
                const label = tronquer(
                    el.value || el.textContent || el.getAttribute('aria-label') || el.title || '',
                    40
                );
                const typeAttr = el.getAttribute('type') ? ` type=${el.getAttribute('type')}` : '';
                return `${decrireElement(el)}${typeAttr}${label ? ' -> "' + label + '"' : ''}`;
            },
            30
        );

        const champs = listerElements(
            'input:not([type=hidden]):not([type=button]):not([type=submit]):not([type=reset]),select,textarea',
            (el) => {
                const typeAttr = el.tagName === 'INPUT' && el.type ? ` (${el.type})` : '';
                const ph = el.getAttribute('placeholder') ? ` ph="${tronquer(el.placeholder, 25)}"` : '';
                return `${decrireElement(el)}${typeAttr}${ph}`;
            },
            30
        );

        const formulaires = listerElements(
            'form',
            (el) => {
                const methode = (el.getAttribute('method') || 'GET').toUpperCase();
                const action = (el.getAttribute('action') || '(courante)').split('?')[0];
                return `${decrireElement(el)} [${methode}] -> ${action}`;
            },
            15
        );

        const tableaux = listerElements(
            'table',
            (el) => {
                const lignes = el.rows ? el.rows.length : el.querySelectorAll('tr').length;
                const entetes = [...el.querySelectorAll('th')]
                    .map((th) => tronquer(th.textContent, 25))
                    .filter(Boolean)
                    .slice(0, 6)
                    .join(' | ');
                return `${decrireElement(el)} (${lignes} lignes)${entetes ? ' [th: ' + entetes + ']' : ''}`;
            },
            20
        );

        const externes = listerElements(
            '[id^="fz"],[class*="fz_"],[class*="fz-"],[data-fz-outil],[data-greazz],button,a,div,span',
            (el) => {
                if (!estElementExterne(el)) return null;
                const txt = tronquer(el.textContent, 30);
                return `${decrireElement(el)}${txt ? ' : "' + txt + '"' : ''}`;
            },
            25
        );

        const liensUtiles = listerElements(
            'a[href]',
            (el) => {
                const href = el.getAttribute('href') || '';
                if (!href || href.startsWith('#') || href.startsWith('javascript:')) return null;
                const hrefSansJt = href.replace(/([?&;])jt=[^&"'#\s]+/g, '$1jt=XXX');
                const texte = tronquer(el.textContent, 28);
                return `${texte ? '"' + texte + '" ' : ''}-> ${tronquer(hrefSansJt, 50)}`;
            },
            20
        );

        const scripts = listerElements(
            'script[src],script[id]',
            (el) => el.id || (el.src || '').split('?')[0],
            20
        );

        const envoisBloc = historiqueEnvois.length
            ? 'ENVOIS TRACES\n  ' + historiqueEnvois.join('\n  ')
            : '';

        const section = [
            'TITRES\n  ' + (titres.join('\n  ') || '(aucun)'),
            'BOUTONS\n  ' + (boutons.join('\n  ') || '(aucun)'),
            'CHAMPS\n  ' + (champs.join('\n  ') || '(aucun)'),
            'FORMULAIRES\n  ' + (formulaires.join('\n  ') || '(aucun)'),
            'TABLEAUX\n  ' + (tableaux.join('\n  ') || '(aucun)'),
            'EXT / SCRIPTS\n  ' + (externes.join('\n  ') || '(aucun)'),
            'LIENS\n  ' + (liensUtiles.join('\n  ') || '(aucun)'),
            'SCRIPTS\n  ' + (scripts.join('\n  ') || '(aucun)'),
            envoisBloc
        ]
            .filter(Boolean)
            .join('\n');

        const tout = lireStockage();
        const cle = clePageCourante();
        tout[cle] = {
            maj: new Date().toISOString().slice(0, 19).replace('T', ' '),
            contenu: section
        };
        ecrireStockage(tout);
        return { cle, entree: tout[cle], tout };
    }

    function genererSelecteur(el) {
        if (!el || el.nodeType !== 1) return '';
        if (el.id) return '#' + CSS.escape(el.id);

        const parts = [];
        let curr = el;
        while (curr && curr.nodeType === 1 && curr !== document.body && parts.length < 5) {
            let part = curr.tagName.toLowerCase();
            if (curr.id) {
                parts.unshift('#' + CSS.escape(curr.id));
                break;
            }
            const cls = [...(curr.classList || [])].filter((c) => !c.startsWith('fz-')).slice(0, 2);
            if (cls.length) part += '.' + cls.map((c) => CSS.escape(c)).join('.');

            const parent = curr.parentElement;
            if (parent) {
                const memeTag = [...parent.children].filter((c) => c.tagName === curr.tagName);
                if (memeTag.length > 1) {
                    part += `:nth-of-type(${memeTag.indexOf(curr) + 1})`;
                }
            }
            parts.unshift(part);
            curr = parent;
        }
        return parts.join(' > ');
    }

    function htmlNettoye(el) {
        const clone = el.cloneNode(true);
        clone.querySelectorAll('script,[data-fz-inspecteur="1"]').forEach((n) => n.remove());
        clone.querySelectorAll('*').forEach((n) => {
            if (n.style && n.dataset?.fzSurvol) {
                n.style.outline = n.dataset.fzAncienOutline || '';
                delete n.dataset.fzSurvol;
                delete n.dataset.fzAncienOutline;
            }
        });
        const cacherValeur = (n) => { if (n.matches('input[type=hidden],input[type=password]')) n.setAttribute('value', 'XXX'); };
        if (clone.matches('input')) cacherValeur(clone);
        clone.querySelectorAll('input').forEach(cacherValeur);
        clone.querySelectorAll('textarea').forEach((n) => { n.textContent = ''; });
        const selecteur = genererSelecteur(el);
        const corps = clone.outerHTML.replace(/([?&;]jt=)[^&"'#\s]+/g, '$1XXX');
        return `<!-- sélecteur: ${selecteur} -->\n${corps}`;
    }

    function masquer(texte) {
        const moi = document.querySelector('#pseudo')?.textContent.trim();
        let s = String(texte)
            .replace(/([?&;( |](?:jt|t)=)[^&"'#\s)<]+/g, '$1XXX')
            .replace(/\b[a-f0-9]{24,}\b/gi, 'XXX');
        if (moi) s = s.split(moi).join('MOI');
        return s;
    }

    async function copierTexte(brut) {
        const actifs = MODULES.filter((m) => !lireDesactives()[m.nom]).map((m) => m.nom).join(', ');
        const texte = masquer(`PAGE ${location.pathname} | écran ${innerWidth}x${innerHeight}\nMODULES ACTIFS ${actifs}\n\n${brut}`);
        return fzCopier(texte);
    }

    function nettoyerSurvol() {
        if (dernierSurvol && dernierSurvol.dataset?.fzSurvol) {
            dernierSurvol.style.outline = dernierSurvol.dataset.fzAncienOutline || '';
            delete dernierSurvol.dataset.fzSurvol;
            delete dernierSurvol.dataset.fzAncienOutline;
        }
        dernierSurvol = null;
    }

    function surlignerCible(el) {
        nettoyerSurvol();
        if (!el || el.nodeType !== 1 || estInspecteur(el)) return;
        cibleActive = el;
        el.dataset.fzSurvol = '1';
        el.dataset.fzAncienOutline = el.style.outline || '';
        el.style.outline = '2px solid #e53935';
        dernierSurvol = el;
        majBarreSelection();
    }

    function activerSelectionHtml(activer) {
        modeSelectionHtml = activer;
        selectionFigee = false;
        cibleActive = null;
        boutonInspecter.textContent = activer ? '🎯 Cible' : '🔍 HTML';
        boutonInspecter.style.background = activer ? '#ffeb3b' : '';
        if (!activer) {
            nettoyerSurvol();
        }
        majBarreSelection();
    }

    async function copierCibleActive() {
        if (!cibleActive) return;
        const code = htmlNettoye(cibleActive);
        activerSelectionHtml(false);
        const ok = await copierTexte(code);
        if (!ok) prompt('Copie le code HTML :', code);
        boutonInspecter.textContent = ok ? '✅ Copié' : '⚠️ Manuel';
        setTimeout(() => {
            if (!modeSelectionHtml) boutonInspecter.textContent = '🔍 HTML';
        }, 2000);
    }

    document.addEventListener(
        'mouseover',
        (e) => {
            if (!modeSelectionHtml || selectionFigee || estInspecteur(e.target)) return;
            surlignerCible(e.target);
        },
        true
    );

    document.addEventListener(
        'click',
        async (e) => {
            if (!modeSelectionHtml || estInspecteur(e.target)) return;
            e.preventDefault();
            e.stopPropagation();

            // PC comme téléphone : on sélectionne, puis ↑ Parent / ↓ Fils, puis Copier
            selectionFigee = true;
            surlignerCible(e.target);
        },
        true
    );

    document.addEventListener('keydown', (e) => {
        if (!modeSelectionHtml || !cibleActive) return;
        if (e.key === 'Escape') {
            activerSelectionHtml(false);
        } else if (e.key === 'ArrowUp' && cibleActive.parentElement && !estInspecteur(cibleActive.parentElement)) {
            e.preventDefault();
            surlignerCible(cibleActive.parentElement);
        } else if (e.key === 'ArrowDown' && cibleActive.firstElementChild) {
            e.preventDefault();
            surlignerCible(cibleActive.firstElementChild);
        } else if (e.key === 'Enter') {
            e.preventDefault();
            copierCibleActive();
        }
    });

    fzInjecterThemeFenetres();
    const barre = document.createElement('div');
    barre.dataset.fzInspecteur = '1';
    barre.style.cssText = [
        'position:fixed',
        'left:8px',
        'bottom:8px',
        'z-index:2147483647',
        'display:flex',
        'flex-wrap:wrap',
        'gap:5px',
        'padding:6px',
        'max-width:calc(100vw - 16px)',
        'background:radial-gradient(ellipse at top,#ead4a0,transparent 80%),linear-gradient(145deg,#dfc28a,#bc9455)',
        'color:#38240e',
        'border:2px solid #88602c',
        'border-radius:12px',
        'box-shadow:0 6px 18px rgba(0,0,0,.35)',
        'font:12px/1.2 Arial,sans-serif'
    ].join(';');

    const barreSelection = document.createElement('div');
    barreSelection.dataset.fzInspecteur = '1';
    barreSelection.style.cssText = [
        'display:none',
        'width:100%',
        'align-items:center',
        'gap:4px',
        'margin-bottom:2px',
        'color:#38240e',
        'font-size:11px'
    ].join(';');

    const labelSelecteur = document.createElement('span');
    labelSelecteur.dataset.fzInspecteur = '1';
    labelSelecteur.style.cssText =
        'flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:#38240e';

    function creerBouton(texte, onClick, bg = '', titre = '') {
        const b = document.createElement('button');
        b.type = 'button';
        b.dataset.fzInspecteur = '1';
        b.className = 'fz-bouton';
        b.textContent = texte;
        if (titre) b.title = titre;
        b.style.cssText = [
            'padding:5px 8px',
            'min-height:28px',
            'font-size:12px',
            bg && bg !== '#fff' ? `background:${bg}` : ''
        ].filter(Boolean).join(';');
        b.addEventListener('click', (e) => {
            e.stopPropagation();
            onClick(b);
        });
        return b;
    }

    function majBarreSelection() {
        if (!modeSelectionHtml) {
            barreSelection.style.display = 'none';
            return;
        }
        barreSelection.style.display = 'flex';
        labelSelecteur.textContent = cibleActive ? genererSelecteur(cibleActive) : 'Tape/clic sur un élément…';
    }

    const btnParent = creerBouton('↑ Parent', () => {
        if (cibleActive?.parentElement && !estInspecteur(cibleActive.parentElement)) {
            surlignerCible(cibleActive.parentElement);
        }
    });
    const btnEnfant = creerBouton('↓ Fils', () => {
        if (cibleActive?.firstElementChild) {
            surlignerCible(cibleActive.firstElementChild);
        }
    });
    const btnCopierSel = creerBouton('📋 Copier', copierCibleActive, '#a5d6a7');

    barreSelection.append(labelSelecteur, btnParent, btnEnfant, btnCopierSel);
    barre.appendChild(barreSelection);

    const btnPage = creerBouton('📋 Page', async (b) => {
        const { cle, entree } = analyserPageCourante();
        const rapport = `=== ${cle} (${entree.maj}) ===\n${entree.contenu}`;
        const ok = await copierTexte(rapport);
        if (!ok) prompt('Copie le rapport de la page :', rapport);
        b.textContent = ok ? '✅ Page' : '⚠️ Manuel';
        setTimeout(() => {
            b.textContent = '📋 Page';
        }, 2000);
    }, '#fff', 'Copier la structure de la page courante');

    const btnTout = creerBouton('📚 Tout', async (b) => {
        const { tout } = analyserPageCourante();
        const rapport = Object.entries(tout)
            .map(([page, entree]) => `=== ${page} (${entree.maj || ''}) ===\n${entree.contenu}`)
            .join('\n\n');
        const ok = await copierTexte(rapport);
        if (!ok) prompt('Copie tout l’historique :', rapport);
        b.textContent = ok ? '✅ Tout' : '⚠️ Manuel';
        setTimeout(() => {
            b.textContent = '📚 Tout';
        }, 2000);
    }, '#fff', 'Copier toutes les pages analysées');

    const boutonInspecter = creerBouton('🔍 HTML', () => {
        activerSelectionHtml(!modeSelectionHtml);
    }, '#fff', 'Sélectionner un élément et copier son HTML nettoyé');

    const btnVider = creerBouton('🗑', (b) => {
        try {
            localStorage.removeItem(CLE_STOCKAGE);
        } catch (e) {}
        historiqueEnvois.length = 0;
        try { sessionStorage.removeItem('fz-inspecteur-envois'); } catch (e) {}
        b.textContent = 'Vidé';
        setTimeout(() => {
            b.textContent = '🗑';
        }, 1800);
    }, '#fff', 'Vider l’historique stocké et les envois tracés');

    barre.append(btnPage, btnTout, boutonInspecter, btnVider);
    document.body.appendChild(barre);

    activerTraceEnvois();
    setTimeout(analyserPageCourante, DELAI_AUTO_MS);

    observer = new MutationObserver((mutations) => {
        const pertinent = mutations.some((m) =>
            [...m.addedNodes].some((n) => n.nodeType === 1 && !estInspecteur(n))
        );
        if (!pertinent) return;
        clearTimeout(timerMutation);
        timerMutation = setTimeout(analyserPageCourante, 800);
    });
    observer.observe(document.body, { childList: true, subtree: true });
}); // fin MODULE INSPECTEUR

/* ══════════════════════════════════════════════════════════════════════
   MODULE SCANNER — Scanner de style (relevé des pages, résumé et charte « Outil SFNL »)
   ══════════════════════════════════════════════════════════════════════ */
lancer('SCANNER', function () {
  'use strict';
  if (window.top !== window.self) return;

  const STORAGE_KEY = 'SFNL_THEME_AND_BLOCKS_V1';
  const TARGET_PAGES = ['/alliance.php', '/Membre.php', '/Armee.php'];
  const pageKey = new URL(location.href).pathname;

  const PROPS = [
    'display', 'position', 'zIndex', 'boxSizing', 'opacity',
    'width', 'minWidth', 'maxWidth', 'height', 'minHeight', 'maxHeight',
    'marginTop', 'marginRight', 'marginBottom', 'marginLeft',
    'paddingTop', 'paddingRight', 'paddingBottom', 'paddingLeft',
    'borderTopWidth', 'borderRightWidth', 'borderBottomWidth', 'borderLeftWidth',
    'borderTopStyle', 'borderRightStyle', 'borderBottomStyle', 'borderLeftStyle',
    'borderTopColor', 'borderRightColor', 'borderBottomColor', 'borderLeftColor',
    'borderTopLeftRadius', 'borderTopRightRadius', 'borderBottomRightRadius', 'borderBottomLeftRadius',
    'boxShadow', 'outline', 'backgroundColor', 'backgroundImage',
    'color', 'fontFamily', 'fontSize', 'fontWeight', 'lineHeight',
    'gap', 'rowGap', 'columnGap'
  ];

  const isSfnlUi = (el) => Boolean(el && el.closest && el.closest('#sfnl-style-panel, #sfnl-toggle'));

  const isTransparent = (bg) =>
    !bg || bg === 'transparent' || bg === 'rgba(0, 0, 0, 0)' || bg === 'rgb(0, 0, 0)';

  const getSelector = (el) => {
    if (el.id) return `#${el.id}`;
    const cls = [...el.classList].filter((c) => c && !c.startsWith('sfnl-')).slice(0, 3);
    return el.tagName.toLowerCase() + (cls.length ? '.' + cls.join('.') : '');
  };

  const pick = (sel, props) => {
    const el = document.querySelector(sel);
    if (!el) return null;
    const s = getComputedStyle(el);
    return Object.fromEntries(props.map((p) => [p, s[p]]));
  };

  const getRealBg = (el) => {
    let cur = el;
    while (cur && cur !== document.documentElement) {
      const s = getComputedStyle(cur);
      if (
        (s.backgroundColor && !isTransparent(s.backgroundColor)) ||
        (s.backgroundImage && s.backgroundImage !== 'none')
      ) {
        return {
          from: cur.tagName.toLowerCase() + (cur.id ? '#' + cur.id : ''),
          backgroundColor: s.backgroundColor,
          backgroundImage: s.backgroundImage
        };
      }
      cur = cur.parentElement;
    }
    return { from: 'none', backgroundColor: 'rgba(0, 0, 0, 0)', backgroundImage: 'none' };
  };

  const extractCssVars = () => {
    const cssVars = {};
    for (const target of [document.documentElement, document.body]) {
      if (!target) continue;
      const s = getComputedStyle(target);
      for (const prop of s) {
        if (prop.startsWith('--')) cssVars[prop] = s.getPropertyValue(prop).trim();
      }
    }
    return cssVars;
  };

  const extractThemeSummary = () => {
    const bodyStyle = getComputedStyle(document.body);
    return {
      title: document.title,
      cssVars: extractCssVars(),
      body: {
        fontFamily: bodyStyle.fontFamily,
        fontSize: bodyStyle.fontSize,
        color: bodyStyle.color,
        effectiveBg: getRealBg(document.body)
      },
      elements: {
        h2: pick('h2', ['fontFamily', 'fontSize', 'fontWeight', 'color', 'marginTop', 'marginBottom', 'paddingTop', 'paddingBottom']),
        h3: pick('h3', ['fontFamily', 'fontSize', 'fontWeight', 'color', 'marginTop', 'marginBottom', 'paddingTop', 'paddingBottom']),
        a: pick('a', ['color', 'fontWeight']),
        button: pick('button, input[type="submit"], input[type="button"]', [
          'fontFamily', 'fontSize', 'color', 'backgroundColor', 'borderColor', 'borderRadius', 'paddingTop', 'paddingRight', 'paddingBottom', 'paddingLeft'
        ]),
        table: pick('table', ['fontFamily', 'fontSize', 'color', 'backgroundColor', 'borderColor', 'width', 'marginTop', 'marginBottom']),
        th: pick('th', ['fontFamily', 'fontSize', 'fontWeight', 'color', 'backgroundColor', 'paddingTop', 'paddingRight', 'paddingBottom', 'paddingLeft', 'borderColor']),
        td: pick('td', ['fontFamily', 'fontSize', 'color', 'backgroundColor', 'paddingTop', 'paddingRight', 'paddingBottom', 'paddingLeft', 'borderColor'])
      }
    };
  };

  const extractDetailedBlocks = () => {
    const candidates = [...document.querySelectorAll(
      'section, article, aside, table, fieldset, form, button, input, select, textarea, div, p, h1, h2, h3'
    )].filter((el) => {
      if (isSfnlUi(el)) return false;
      const r = el.getBoundingClientRect();
      if (r.width < 24 || r.height < 18) return false;
      const cs = getComputedStyle(el);
      if (cs.display === 'none' || cs.visibility === 'hidden') return false;

      const hasBorder =
        parseFloat(cs.borderTopWidth) > 0 ||
        parseFloat(cs.borderRightWidth) > 0 ||
        parseFloat(cs.borderBottomWidth) > 0 ||
        parseFloat(cs.borderLeftWidth) > 0;

      return (
        !isTransparent(cs.backgroundColor) ||
        cs.backgroundImage !== 'none' ||
        cs.boxShadow !== 'none' ||
        hasBorder ||
        ['TABLE', 'BUTTON', 'INPUT', 'SELECT', 'TEXTAREA', 'H1', 'H2', 'H3'].includes(el.tagName)
      );
    });

    const groups = new Map();

    for (const el of candidates) {
      const cs = getComputedStyle(el);
      const rect = el.getBoundingClientRect();
      const styles = {};
      for (const p of PROPS) styles[p] = cs[p];

      const geometry = {
        rect: {
          x: Math.round(rect.left),
          y: Math.round(rect.top),
          width: Math.round(rect.width),
          height: Math.round(rect.height)
        },
        margin: `${cs.marginTop} ${cs.marginRight} ${cs.marginBottom} ${cs.marginLeft}`,
        padding: `${cs.paddingTop} ${cs.paddingRight} ${cs.paddingBottom} ${cs.paddingLeft}`,
        borders: {
          top: `${cs.borderTopWidth} ${cs.borderTopStyle} ${cs.borderTopColor}`,
          right: `${cs.borderRightWidth} ${cs.borderRightStyle} ${cs.borderRightColor}`,
          bottom: `${cs.borderBottomWidth} ${cs.borderBottomStyle} ${cs.borderBottomColor}`,
          left: `${cs.borderLeftWidth} ${cs.borderLeftStyle} ${cs.borderLeftColor}`
        },
        radius: `${cs.borderTopLeftRadius} ${cs.borderTopRightRadius} ${cs.borderBottomRightRadius} ${cs.borderBottomLeftRadius}`,
        shadow: cs.boxShadow,
        surface: {
          backgroundColor: cs.backgroundColor,
          backgroundImage: cs.backgroundImage,
          opacity: cs.opacity,
          zIndex: cs.zIndex
        }
      };

      const sig = JSON.stringify({
        tag: el.tagName,
        bg: cs.backgroundColor,
        b: [geometry.borders.top, geometry.borders.right, geometry.borders.bottom, geometry.borders.left],
        r: geometry.radius,
        s: geometry.shadow,
        p: geometry.padding,
        m: geometry.margin,
        f: `${cs.fontSize}/${cs.fontWeight}`
      });

      if (!groups.has(sig)) {
        groups.set(sig, { selector: getSelector(el), tag: el.tagName, count: 0, geometry, styles });
      }
      groups.get(sig).count += 1;
    }

    return {
      totalMatchedElements: candidates.length,
      distinctBlocks: [...groups.values()].sort((a, b) => b.count - a.count).slice(0, 50)
    };
  };

  const scanCurrentPage = () => {
    const blocksData = extractDetailedBlocks();
    return {
      url: location.href,
      pathname: pageKey,
      scannedAt: new Date().toISOString(),
      viewport: { width: window.innerWidth, height: window.innerHeight },
      theme: extractThemeSummary(),
      ...blocksData
    };
  };

  // Stockage : localStorage uniquement (la Boîte à outils n'utilise pas les fonctions GM_*).
  const loadStore = () => {
    let raw = null;
    try { raw = localStorage.getItem(STORAGE_KEY); } catch (_) {}
    if (!raw) return { pages: {} };
    try {
      const parsed = JSON.parse(raw);
      return parsed && typeof parsed === 'object' ? { pages: parsed.pages || {} } : { pages: {} };
    } catch (_) {
      return { pages: {} };
    }
  };

  const saveStore = (store) => {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(store)); } catch (_) {}
  };

  const topFreq = (items, limit = 3) => {
    const freq = new Map();
    for (const item of items) {
      if (!item) continue;
      freq.set(item, (freq.get(item) || 0) + 1);
    }
    return [...freq.entries()]
      .sort((a, b) => b[1] - a[1])
      .slice(0, limit)
      .map(([val, count]) => `${val} (${count})`);
  };

  const mostFrequent = (items) => topFreq(items, 1)[0]?.replace(/\s*\(\d+\)$/, '') || null;

  const buildSummaryText = (store) => {
    const pages = Object.values(store.pages || {});
    if (!pages.length) {
      return 'Aucune page scannée pour le moment. Visite /alliance.php, /Membre.php ou /Armee.php.';
    }

    const allBlocks = pages.flatMap((p) => p.distinctBlocks || []);

    const fonts = [
      ...pages.map((p) => p.theme?.body?.fontFamily),
      ...allBlocks.map((b) => b.styles?.fontFamily)
    ];
    const bodySizes = pages.map((p) => p.theme?.body?.fontSize);
    const tableSizes = pages.map((p) => p.theme?.elements?.table?.fontSize);
    const h2Colors = pages.map((p) => p.theme?.elements?.h2?.color);
    const linkColors = pages.map((p) => p.theme?.elements?.a?.color);

    const cardBgs = allBlocks
      .map((b) => b.geometry?.surface?.backgroundColor)
      .filter((c) => !isTransparent(c));
    const paddings = allBlocks.map((b) => b.geometry?.padding).filter((p) => p && p !== '0px 0px 0px 0px');
    const margins = allBlocks.map((b) => b.geometry?.margin).filter((m) => m && m !== '0px 0px 0px 0px');
    const borders = allBlocks.flatMap((b) => {
      const bd = b.geometry?.borders || {};
      return [bd.top, bd.right, bd.bottom, bd.left].filter(
        (val) => val && !val.startsWith('0px') && !val.includes('none')
      );
    });
    const radii = allBlocks.map((b) => b.geometry?.radius).filter((r) => r && r !== '0px 0px 0px 0px');
    const shadows = allBlocks.map((b) => b.geometry?.shadow).filter((s) => s && s !== 'none');

    const lines = [
      `=== RÉSUMÉ CHARTES & BLOCS - OUTIL SFNL ===`,
      `Pages scannées (${pages.length}) : ${pages.map((p) => `${p.pathname} [${p.viewport?.width}x${p.viewport?.height}]`).join(', ')}`,
      ``,
      `1. TYPOGRAPHIE & COULEURS`,
      `- Polices : ${topFreq(fonts, 2).join(' | ') || 'n/a'}`,
      `- Tailles body / table : ${topFreq(bodySizes, 2).join(', ') || 'n/a'} / ${topFreq(tableSizes, 2).join(', ') || 'n/a'}`,
      `- Couleurs liens / h2 : ${topFreq(linkColors, 2).join(', ') || 'n/a'} / ${topFreq(h2Colors, 2).join(', ') || 'n/a'}`,
      ``,
      `2. GÉOMÉTRIE, ESPACEMENTS, BORDURES & OMBRES`,
      `- Fonds non transparents : ${topFreq(cardBgs, 3).join(' | ') || 'aucun (fonds majoritairement transparents/sprites)'}`,
      `- Paddings fréquents : ${topFreq(paddings, 3).join(' | ') || '0px'}`,
      `- Margins fréquentes : ${topFreq(margins, 3).join(' | ') || '0px'}`,
      `- Bordures actives : ${topFreq(borders, 3).join(' | ') || 'aucune'}`,
      `- Border-radius : ${topFreq(radii, 2).join(' | ') || '0px (coins droits)'}`,
      `- Ombres (box-shadow) : ${topFreq(shadows, 2).join(' | ') || 'none'}`,
      ``,
      `3. DÉTAIL PAR PAGE`
    ];

    for (const p of pages) {
      const gauche = (p.distinctBlocks || []).find((b) => b.selector === '#gauche');
      const topSelectors = (p.distinctBlocks || [])
        .slice(0, 5)
        .map((b) => `${b.selector} (x${b.count}, ${b.geometry?.rect?.width}x${b.geometry?.rect?.height}, p:${b.geometry?.padding}, b:${b.geometry?.borders?.top})`)
        .join(' ; ');

      lines.push(
        `- ${p.pathname} (${p.distinctBlocks?.length || 0} signatures, #gauche: ${gauche ? `${gauche.geometry.rect.width}px` : 'n/a'}) -> ${topSelectors || 'aucun bloc'}`
      );
    }

    return lines.join('\n');
  };

  const buildCharterCode = (store) => {
    const pagesList = Object.values(store.pages || {});
    const allBlocks = pagesList.flatMap((p) => p.distinctBlocks || []);

    const themeBgs = pagesList.map((p) => p.theme?.body?.effectiveBg?.backgroundColor).filter((c) => !isTransparent(c));
    const blockBgs = allBlocks.map((b) => b.geometry?.surface?.backgroundColor).filter((c) => !isTransparent(c));
    const borders = allBlocks.flatMap((b) => {
      const bd = b.geometry?.borders || {};
      return [bd.top, bd.right, bd.bottom, bd.left].filter(
        (val) => val && !val.startsWith('0px') && !val.includes('none')
      );
    });
    const radii = allBlocks.map((b) => b.geometry?.radius).filter((r) => r && r !== '0px 0px 0px 0px');
    const shadows = allBlocks.map((b) => b.geometry?.shadow).filter((s) => s && s !== 'none');
    const paddings = allBlocks.map((b) => b.geometry?.padding).filter((p) => p && p !== '0px 0px 0px 0px');
    const margins = allBlocks.map((b) => b.geometry?.margin).filter((m) => m && m !== '0px 0px 0px 0px');
    const fonts = [
      ...pagesList.map((p) => p.theme?.body?.fontFamily).filter(Boolean),
      ...allBlocks.map((b) => b.styles?.fontFamily).filter(Boolean)
    ];
    const colors = [
      ...pagesList.map((p) => p.theme?.elements?.a?.color).filter(Boolean),
      ...pagesList.map((p) => p.theme?.body?.color).filter(Boolean)
    ];

    const charter = {
      name: 'Outil SFNL',
      version: '1.3.0',
      generatedFromPages: pagesList.map((p) => p.pathname),
      tokens: {
        colors: {
          textPrimary: mostFrequent(colors) || 'rgb(211, 217, 184)',
          surfacePage: mostFrequent(themeBgs) || '#121512',
          surfaceCard: mostFrequent(blockBgs) || '#1b201c',
          surfaceElevated: '#242b25',
          borderDefault: mostFrequent(borders) || '1px solid rgba(211, 172, 101, 0.45)',
          accent: '#d3ac65'
        },
        spacing: {
          cardPadding: mostFrequent(paddings) || '10px 12px',
          blockMargin: mostFrequent(margins) || '8px 0px',
          gapSm: '6px',
          gapMd: '12px',
          gapLg: '18px'
        },
        geometry: {
          radius: mostFrequent(radii) || '6px',
          shadow: mostFrequent(shadows) || '0 4px 12px rgba(0, 0, 0, 0.35)',
          boxSizing: 'border-box'
        },
        typography: {
          fontFamily: mostFrequent(fonts) || 'Verdana, "Trebuchet MS", Tahoma, Arial, Helvetica, sans-serif',
          fontSizeBase: mostFrequent(pagesList.map((p) => p.theme?.elements?.table?.fontSize).filter(Boolean)) || '12.8px',
          lineHeightBase: '1.4'
        }
      }
    };

    const cssSnippet = `
/* Charte Graphique Centralisée - Outil SFNL */
.sfnl-box, .sfnl-card {
  box-sizing: ${charter.tokens.geometry.boxSizing};
  background: ${charter.tokens.colors.surfaceCard};
  color: ${charter.tokens.colors.textPrimary};
  border: ${charter.tokens.geometry.radius ? charter.tokens.colors.borderDefault : '1px solid #d3ac65'};
  border-radius: ${charter.tokens.geometry.radius};
  box-shadow: ${charter.tokens.geometry.shadow};
  padding: ${charter.tokens.spacing.cardPadding};
  margin: ${charter.tokens.spacing.blockMargin};
  font-family: ${charter.tokens.typography.fontFamily};
  font-size: ${charter.tokens.typography.fontSizeBase};
  line-height: ${charter.tokens.typography.lineHeightBase};
}
.sfnl-title {
  margin: 0 0 ${charter.tokens.spacing.gapSm} 0;
  font-weight: 700;
  color: ${charter.tokens.colors.accent};
  border-bottom: ${charter.tokens.colors.borderDefault};
  padding-bottom: 6px;
}
.sfnl-btn {
  cursor: pointer;
  border-radius: ${charter.tokens.geometry.radius};
  border: ${charter.tokens.colors.borderDefault};
  padding: 6px 10px;
  font-family: inherit;
}
@media (max-width: 768px) {
  .sfnl-box, .sfnl-card {
    padding: 10px;
    border-radius: 4px;
  }
}`.trim();

    return `window.SFNL_CHARTE = ${JSON.stringify(charter, null, 2)};\n\nwindow.SFNL_CHARTE_CSS = \`\n${cssSnippet}\n\`;`;
  };

  const copierTexte = (txt) => fzCopier(txt);

  const style = document.createElement('style');
  style.textContent = `
    #sfnl-toggle {
      position: fixed; right: 12px; bottom: 12px; z-index: 999998;
      width: 38px; height: 38px; padding: 0; border-radius: 50%;
      border: 1px solid #d3ac65; background: #1b1b1b; color: #f6dfad;
      font-size: 18px; line-height: 1; cursor: pointer;
      box-shadow: 0 3px 10px rgba(0, 0, 0, 0.45);
    }
    #sfnl-style-panel {
      position: fixed; top: 12px; right: 12px; width: 360px;
      max-width: calc(100vw - 24px); max-height: calc(100vh - 24px); overflow-y: auto;
      z-index: 999999; background: #1b1b1b; color: #f3f4f6;
      border: 1px solid #d3ac65; border-radius: 8px;
      box-shadow: 0 6px 20px rgba(0, 0, 0, 0.5);
      font-family: system-ui, -apple-system, sans-serif; font-size: 12px; line-height: 1.4;
      box-sizing: border-box; text-align: left;
    }
    #sfnl-style-panel[hidden] { display: none !important; }
    #sfnl-style-panel * { box-sizing: border-box; }
    .sfnl-hdr {
      display: flex; align-items: center; justify-content: space-between;
      padding: 8px 10px; background: #252525;
      border-bottom: 1px solid rgba(211, 172, 101, 0.35);
      border-radius: 8px 8px 0 0; font-weight: 700;
    }
    .sfnl-body { padding: 10px; }
    .sfnl-pages { display: flex; gap: 5px; flex-wrap: wrap; margin-bottom: 8px; }
    .sfnl-badge {
      padding: 2px 7px; border-radius: 4px; font-size: 11px;
      border: 1px solid #444; background: #2b2b2b; color: #aaa;
    }
    .sfnl-badge.ok { border-color: #d3ac65; background: rgba(211, 172, 101, 0.16); color: #f6dfad; }
    .sfnl-actions { display: grid; grid-template-columns: 1fr 1fr; gap: 6px; margin-bottom: 8px; }
    .sfnl-btn {
      padding: 6px 8px; border-radius: 6px; border: 1px solid #555;
      background: #2c2c2c; color: #fff; cursor: pointer; font-size: 11px; font-weight: 600;
    }
    .sfnl-btn:hover { background: #383838; }
    .sfnl-btn.gold { background: #d3ac65; border-color: #d3ac65; color: #111; font-weight: 700; }
    .sfnl-btn.gold:hover { background: #e0bc79; }
    .sfnl-out {
      width: 100%; height: 170px; background: #111; color: #e5e7eb;
      border: 1px solid #3f3f46; border-radius: 6px; padding: 6px;
      font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 10.5px; resize: vertical;
    }
    .sfnl-status { margin-top: 6px; font-size: 11px; color: #f6dfad; min-height: 16px; }
  `;
  document.head.appendChild(style);

  const store = loadStore();

  const renderBadges = (currentStore) => {
    const tracked = new Set([...TARGET_PAGES, ...Object.keys(currentStore.pages || {})]);
    return [...tracked].map((p) => {
      const entry = currentStore.pages?.[p];
      const count = entry?.distinctBlocks?.length || 0;
      return `<span class="sfnl-badge ${entry ? 'ok' : ''}">${p} (${entry ? count : '—'})</span>`;
    }).join('');
  };

  const toggle = document.createElement('button');
  toggle.type = 'button';
  toggle.id = 'sfnl-toggle';
  toggle.title = 'Scanner de style';
  toggle.textContent = '🎨';

  const panel = document.createElement('div');
  panel.id = 'sfnl-style-panel';
  panel.hidden = true;
  panel.innerHTML = `
    <div class="sfnl-hdr">
      <span>Outil SFNL — Scanner & Résumé</span>
      <div style="display:flex;gap:4px;">
        <button type="button" class="sfnl-btn" id="sfnl-min" style="padding:2px 6px;">—</button>
        <button type="button" class="sfnl-btn" id="sfnl-close" style="padding:2px 6px;">✕</button>
      </div>
    </div>
    <div class="sfnl-body" id="sfnl-body">
      <div class="sfnl-pages" id="sfnl-badges">${renderBadges(store)}</div>
      <div class="sfnl-actions">
        <button type="button" class="sfnl-btn gold" id="sfnl-summary">Résumé lisible</button>
        <button type="button" class="sfnl-btn gold" id="sfnl-copy-summary">Copier Résumé</button>
        <button type="button" class="sfnl-btn" id="sfnl-rescan">Re-scanner page</button>
        <button type="button" class="sfnl-btn" id="sfnl-gen-charter">Générer Charte</button>
        <button type="button" class="sfnl-btn" id="sfnl-copy-all">Copier JSON brut</button>
        <button type="button" class="sfnl-btn" id="sfnl-clear">Vider</button>
      </div>
      <textarea class="sfnl-out" id="sfnl-out" placeholder="Clique sur « Résumé lisible » ou « Copier Résumé »..."></textarea>
      <div class="sfnl-status" id="sfnl-status">Pages scannées : ${Object.keys(store.pages).length} (${pageKey})</div>
    </div>
  `;

  document.body.append(toggle, panel);

  const outEl = panel.querySelector('#sfnl-out');
  const statusEl = panel.querySelector('#sfnl-status');
  const badgesEl = panel.querySelector('#sfnl-badges');
  const bodyEl = panel.querySelector('#sfnl-body');

  toggle.addEventListener('click', (e) => { e.preventDefault(); e.stopPropagation(); panel.hidden = !panel.hidden; });
  panel.querySelector('#sfnl-min').addEventListener('click', () => {
    bodyEl.style.display = bodyEl.style.display === 'none' ? 'block' : 'none';
  });
  panel.querySelector('#sfnl-close').addEventListener('click', () => { panel.hidden = true; });

  // Relevé de la page courante (une fois la page installée, puis à la demande).
  function relever() {
    const current = loadStore();
    const rep = scanCurrentPage();
    current.pages[pageKey] = rep;
    saveStore(current);
    window.__SFNL_LAST_REPORT__ = rep;
    badgesEl.innerHTML = renderBadges(current);
    return { current, rep };
  }
  setTimeout(() => {
    try {
      const { current } = relever();
      statusEl.textContent = `Pages scannées : ${Object.keys(current.pages).length} (${pageKey})`;
    } catch (e) { console.error('[Fourmizzz - Boîte à outils] SCANNER :', e); }
  }, 1500);

  panel.querySelector('#sfnl-rescan').addEventListener('click', () => {
    const { current, rep } = relever();
    outEl.value = buildSummaryText(current);
    statusEl.textContent = `Mis à jour ${pageKey} (${rep.distinctBlocks.length} blocs).`;
  });

  panel.querySelector('#sfnl-summary').addEventListener('click', () => {
    const current = loadStore();
    outEl.value = buildSummaryText(current);
    statusEl.textContent = `Résumé généré sur ${Object.keys(current.pages).length} page(s).`;
  });

  panel.querySelector('#sfnl-copy-summary').addEventListener('click', async (e) => {
    const btn = e.currentTarget;
    const current = loadStore();
    const summary = buildSummaryText(current);
    outEl.value = summary;
    const ok = await copierTexte(summary);
    btn.textContent = ok ? 'Résumé copié !' : 'Échec copie';
    statusEl.textContent = ok ? 'Résumé copié dans le presse-papiers.' : 'Copie auto bloquée, résumé affiché.';
    setTimeout(() => { btn.textContent = 'Copier Résumé'; }, 1500);
  });

  panel.querySelector('#sfnl-gen-charter').addEventListener('click', () => {
    const current = loadStore();
    outEl.value = buildCharterCode(current);
    statusEl.textContent = `Charte générée (${Object.keys(current.pages).length} page(s)).`;
  });

  panel.querySelector('#sfnl-copy-all').addEventListener('click', async (e) => {
    const btn = e.currentTarget;
    const current = loadStore();
    const payload = JSON.stringify({
      totalPages: Object.keys(current.pages || {}).length,
      pages: current.pages
    }, null, 2);
    outEl.value = payload;
    const ok = await copierTexte(payload);
    btn.textContent = ok ? 'JSON copié !' : 'Échec copie';
    setTimeout(() => { btn.textContent = 'Copier JSON brut'; }, 1500);
  });

  panel.querySelector('#sfnl-clear').addEventListener('click', () => {
    const empty = { pages: {} };
    saveStore(empty);
    badgesEl.innerHTML = renderBadges(empty);
    outEl.value = '';
    statusEl.textContent = 'Données effacées.';
  });
}); // fin MODULE SCANNER


/* ══════════════════════════════════════════════════════════════════════
   MODULE EXPORT-TDC — Export des chasses vers une feuille de calcul (forum)
   ══════════════════════════════════════════════════════════════════════ */
lancer('EXPORT-TDC', function () {
    'use strict';

    if (!location.pathname.toLowerCase().endsWith('/alliance.php')) return;

    // Adresse et clé gardées dans le navigateur : rien de secret dans le script publié.
    const CLE_CONFIG = 'fz_export_tdc';
    function lireConfig(redemander) {
        let c = null;
        try { c = JSON.parse(localStorage.getItem(CLE_CONFIG)); } catch (e) {}
        if (c && c.url && c.cle && !redemander) return c;
        const url = (prompt('Adresse de l’application Apps Script (https://script.google.com/…/exec) :', c?.url || '') || '').trim();
        const cle = url && (prompt('Clé d’export :', c?.cle || '') || '').trim();
        if (!url.startsWith('https://script.google.com/') || !cle) return null;
        try { localStorage.setItem(CLE_CONFIG, JSON.stringify({ url, cle })); } catch (e) {}
        return { url, cle };
    }

    // \u2b06\ufe0f = ⬆️, \u2191 = ↑
    const REGEX_CHASSE = /^(?:(?:\u2b06\ufe0f?|\u2191))?\s*([^:]+?)\s*:\s*([\d.,\s]+(?:[kmgt])?)\s*cm(?:²|2)\s+le\s+(\d{1,2})\/(\d{1,2})\/(\d{2}|\d{4})$/i;

    let enCours = false;
    let timerMaj = null;

    function nettoyerLigne(ligne) {
        return ligne
            .replace(/[\u00a0\u202f]/g, ' ')
            .replace(/\s+/g, ' ')
            .trim();
    }

    function extraireDepuisZone(zone) {
        if (!zone) return [];
        const clone = zone.cloneNode(true);
        clone.querySelectorAll('span[style*="float:right"], #btn-export-tdc').forEach(el => el.remove());

        const texte = clone.innerText || '';
        const lignesBrutes = texte.split(/\r?\n/).map(nettoyerLigne).filter(Boolean);

        let sectionActive = null; // 'RETOURS' | 'HISTORIQUE' | null
        const resultat = [];

        for (const ligne of lignesBrutes) {
            const upper = ligne.toUpperCase();

            if (upper.includes('RETOURS POSTES')) {
                sectionActive = 'RETOURS';
                continue;
            }

            if (upper.includes('HISTORIQUE')) {
                sectionActive = 'HISTORIQUE';
                continue;
            }

            if (
                upper.startsWith('CHASSEURS') ||
                upper.startsWith('PASSEURS') ||
                upper.includes('FLOODEZ') ||
                upper.startsWith('LIEN FICHIER')
            ) {
                sectionActive = null;
                continue;
            }

            if (sectionActive && REGEX_CHASSE.test(ligne)) {
                resultat.push(ligne);
            }
        }

        return resultat;
    }

    function trouverBlocChasse() {
        const forum = document.querySelector('#forum') || document.body;
        if (!forum) return { lignes: [] };

        const candidats = Array.from(
            forum.querySelectorAll('[id^="editMessage"], [id^="editTopic"]')
        );

        let meilleuresLignes = [];

        for (const zone of candidats) {
            const lignes = extraireDepuisZone(zone);
            if (lignes.length > meilleuresLignes.length) {
                meilleuresLignes = lignes;
            }
        }

        if (meilleuresLignes.length === 0) {
            meilleuresLignes = extraireDepuisZone(forum);
        }

        return { lignes: meilleuresLignes };
    }

    function envoyerChasses(lignes, bouton, redemander) {
        if (!lignes || !lignes.length) {
            alert('Aucune ligne RETOURS POSTES ou HISTORIQUE détectée sur la vue actuelle.');
            return;
        }

        const config = lireConfig(redemander);
        if (!config) return;

        const payload = {
            cle: config.cle,
            lignes: lignes
        };

        console.group('[Export TDC] Payload envoyé');
        console.log('URL cible:', config.url);
        console.log('Nombre de lignes:', payload.lignes.length);
        console.table(payload.lignes.map((ligne, idx) => ({ '#': idx + 1, ligne })));
                console.groupEnd();

        const texteInitial = bouton.dataset.libelle;
        bouton.dataset.envoi = '1';
        ecrireLibelle(bouton, 'Envoi...');

        fetch(config.url, {
            method: 'POST',
            mode: 'no-cors',
            headers: {
                'Content-Type': 'text/plain;charset=utf-8'
            },
            body: JSON.stringify(payload)
        })
            .then(() => {
                delete bouton.dataset.envoi;
                ecrireLibelle(bouton, texteInitial);
                alert(`Export envoyé (${lignes.length} ligne(s)).\n\n` + lignes.join('\n'));
            })
            .catch((err) => {
                delete bouton.dataset.envoi;
                ecrireLibelle(bouton, texteInitial);
                console.error('[Export TDC] Erreur fetch :', err);
                alert('Erreur lors de l’envoi : ' + err.message);
            });
    }

    // Le milieu de « Répondre » est en position absolue : on réserve sa largeur à droite
    function ajusterLargeur(btn) {
        const milieu = btn.querySelector('div');
        if (!milieu || btn.style.cssFloat !== 'right') return;
        const depasse = milieu.offsetLeft + milieu.offsetWidth + 5 - btn.offsetWidth;
        btn.style.marginRight = Math.max(0, depasse) + 'px';
    }

    const ICONE_EXPORT = `<svg width="25" height="23" viewBox="0 0 25 23" stroke-linejoin="round" style="vertical-align:top; background:url('images/bouton/nouveau_sujet_milieu.png') repeat">
        <rect x="10" y="4" width="14" height="15" rx="3" fill="#fff"/>
        <path d="M10 9V7a3 3 0 0 1 3-3h8a3 3 0 0 1 3 3v2z" fill="#3fa34d"/>
        <path d="M10 14h14M17 9v10" stroke="#a9d8a9" fill="none"/>
        <rect x="10" y="4" width="14" height="15" rx="3" fill="none" stroke="#1f6b2c" stroke-width="1.5"/>
        <path d="M1 9.5h5v-3l7 5-7 5v-3H1z" fill="#ffb020" stroke="#8a5200"/>
    </svg>`;

    function ecrireLibelle(btn, texte) {
        btn.dataset.libelle = texte;
        const cible = btn.querySelector('span') || btn;
        if (cible.textContent !== texte) cible.textContent = texte;
        ajusterLargeur(btn);
    }

    function placerBouton(btn) {
        const repondre = Array.from(document.querySelectorAll('#forum div[onclick*="xajax_repondre"]')).pop();

        if (repondre) {
            // Copie de l'habillage de « Répondre » (images et textes)
            if (!btn.querySelector('span')) {
                btn.innerHTML = repondre.innerHTML;
                btn.querySelector('span').style.outline = '';
                btn.querySelector('div').style.paddingLeft = '6px'; // espace après l'icône
                // Remplace la bulle par une icône d'export
                const bulle = btn.querySelector('img');
                if (bulle) bulle.outerHTML = ICONE_EXPORT;
                const bout = btn.querySelector('div img');
                if (bout) {
                    const gauche = bout.cloneNode();
                    gauche.setAttribute('style', 'position:absolute; right:100%; top:0; transform:scaleX(-1)');
                    btn.appendChild(gauche);
                }
                btn.querySelectorAll('img').forEach(img => img.addEventListener('load', () => ajusterLargeur(btn)));
            }
            btn.setAttribute('style', 'float:right; height:23px; display:inline-block; position:relative; white-space:nowrap; cursor:pointer');
            repondre.style.verticalAlign = 'top';
            if (repondre.previousElementSibling !== btn) {
                repondre.insertAdjacentElement('beforebegin', btn);
            }
        } else {
            btn.remove();
            return;
        }

        ecrireLibelle(btn, btn.dataset.libelle || 'Exporter chasses');
    }

    function synchroniserBouton() {
        if (enCours) return;
        enCours = true;

        try {
            const { lignes } = trouverBlocChasse();
            let btn = document.getElementById('btn-export-tdc');

            // Uniquement sur un sujet du forum contenant des chasses
            if (!lignes.length || !document.querySelector('#forum div[onclick*="xajax_repondre"]')) {
                if (btn) btn.remove();
                return;
            }

            if (!btn) {
                btn = document.createElement('div');
                btn.id = 'btn-export-tdc';

                btn.addEventListener('click', (e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    if (btn.dataset.envoi) return;
                    const courant = trouverBlocChasse();
                    const lignesAJour = courant ? courant.lignes : [];
                    ecrireLibelle(btn, `Exporter chasses (${lignesAJour.length})`);
                    envoyerChasses(lignesAJour, btn, e.shiftKey); // Maj+clic : changer adresse ou clé
                });
            }

            placerBouton(btn);
            ecrireLibelle(btn, btn.dataset.envoi ? 'Envoi...' : `Exporter chasses (${lignes.length})`);
        } catch (err) {
            console.error('[Export TDC] Erreur synchronisation :', err);
        } finally {
            enCours = false;
        }
    }

    function programmerSynchro(delai = 250) {
        clearTimeout(timerMaj);
        timerMaj = setTimeout(synchroniserBouton, delai);
    }

    const origOpen = XMLHttpRequest.prototype.open;
    const origSend = XMLHttpRequest.prototype.send;

    XMLHttpRequest.prototype.open = function (...args) {
        this._urlXhr = args[1] || '';
        return origOpen.apply(this, args);
    };

    XMLHttpRequest.prototype.send = function (...args) {
        this.addEventListener('loadend', () => {
            const urlStr = String(this._urlXhr || '');
            const bodyStr = String(args[0] || '');
            if (
                urlStr.includes('alliance.php') ||
                bodyStr.includes('callGetTopic') ||
                bodyStr.includes('callGetForum') ||
                bodyStr.includes('callGet')
            ) {
                programmerSynchro(250);
                setTimeout(synchroniserBouton, 700);
            }
        });
        return origSend.apply(this, args);
    };

    document.addEventListener('click', (e) => {
        if (e.target && e.target.closest && e.target.closest('#forum')) {
            programmerSynchro(300);
            setTimeout(synchroniserBouton, 800);
        }
    });

    const observateurForum = new MutationObserver(() => {
        const forum = document.querySelector('#forum');
        if (forum && !document.getElementById('btn-export-tdc')) {
            programmerSynchro(150);
        }
    });

    function demarrerObservateur() {
        const cible = document.querySelector('#forum') || document.body;
        if (cible) {
            observateurForum.observe(cible, { childList: true, subtree: true });
        }
        synchroniserBouton();
        setTimeout(synchroniserBouton, 600);
        setTimeout(synchroniserBouton, 1500);
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', demarrerObservateur);
    } else {
        demarrerObservateur();
    }
}); // fin MODULE EXPORT-TDC

/* ══════════════════════════════════════════════════════════════════════
   MODULE PROFILER — Analyse d'habitudes (Traceur + forum) et guerre
   ══════════════════════════════════════════════════════════════════════ */
  lancer('PROFILER', function () {
    'use strict';
    if (window.top !== window.self) return;

    const API = '/api/exports/';
    const TRANCHES_2H = [
      [0, 2, '00h-02h'], [2, 4, '02h-04h'], [4, 6, '04h-06h'], [6, 8, '06h-08h'],
      [8, 10, '08h-10h'], [10, 12, '10h-12h'], [12, 14, '12h-14h'], [14, 16, '14h-16h'],
      [16, 18, '16h-18h'], [18, 20, '18h-20h'], [20, 22, '20h-22h'], [22, 24, '22h-00h']
    ];

    const cacheVersions = new Map();
    const cacheXajaxReponses = new Map();
    let listeVersionsCache = null;

    const STORAGE_KEY_FORUM_IDS = 'fz_profiler_forum_ids_v1';
    const STORAGE_KEY_TOPIC_IDS = 'fz_profiler_topic_ids_v1';

    function chargerIdsStockes(cle) {
      try {
        const raw = localStorage.getItem(cle);
        const arr = raw ? JSON.parse(raw) : [];
        return new Set(Array.isArray(arr) ? arr.map(String) : []);
      } catch (_) {
        return new Set();
      }
    }

    function sauvegarderIdsStockes(cle, setIds) {
      try {
        localStorage.setItem(cle, JSON.stringify([...setIds].slice(-100)));
      } catch (_) {}
    }

    const forumIdsConnus = chargerIdsStockes(STORAGE_KEY_FORUM_IDS);
    const topicIdsConnus = chargerIdsStockes(STORAGE_KEY_TOPIC_IDS);

    const norm = (s) => String(s || '')
      .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
      .toLowerCase().trim();

    const toDate = (v) => new Date(Date.UTC(
      +v.slice(0, 4), +v.slice(4, 6) - 1, +v.slice(6, 8),
      +v.slice(8, 10), +v.slice(10, 12)
    ));

    const heureParisInt = (v) => {
      const d = toDate(v);
      try {
        const parts = new Intl.DateTimeFormat('en-GB', {
          timeZone: 'Europe/Paris', hour: '2-digit', hourCycle: 'h23'
        }).formatToParts(d);
        const h = parseInt(parts.find((x) => x.type === 'hour')?.value ?? '0', 10);
        return Number.isNaN(h) ? 0 : h;
      } catch (_) {
        return d.getHours();
      }
    };

    const tranche2hIndex = (h) => Math.max(0, Math.min(11, Math.floor((((h % 24) + 24) % 24) / 2)));

    function extraireIdsDepuisHtml(htmlStr) {
      if (!htmlStr) return false;
      let ajoute = false;
      for (const m of htmlStr.matchAll(/(?:xajax_)?callGetForum\s*\(\s*['"]?(\d+)['"]?/gi)) {
        if (!forumIdsConnus.has(m[1])) { forumIdsConnus.add(m[1]); ajoute = true; }
      }
      for (const m of htmlStr.matchAll(/(?:xajax_)?callGetTopic\s*\(\s*['"]?(\d+)['"]?/gi)) {
        if (!topicIdsConnus.has(m[1])) { topicIdsConnus.add(m[1]); ajoute = true; }
      }
      for (const m of htmlStr.matchAll(/(?:getTopic|loadTopic|openTopic|voirSujet|lireSujet)\s*\(\s*['"]?(\d+)['"]?/gi)) {
        if (!topicIdsConnus.has(m[1])) { topicIdsConnus.add(m[1]); ajoute = true; }
      }
      for (const m of htmlStr.matchAll(/[?&](?:topic|id_topic|sujet|id)=(\d+)\b/gi)) {
        if (!topicIdsConnus.has(m[1])) { topicIdsConnus.add(m[1]); ajoute = true; }
      }
      for (const m of htmlStr.matchAll(/(?:topic[_-]?id|sujet[_-]?id|callGetTopic[^\d]{0,20})(\d{4,8})/gi)) {
        if (!topicIdsConnus.has(m[1])) { topicIdsConnus.add(m[1]); ajoute = true; }
      }
      if (ajoute) {
        sauvegarderIdsStockes(STORAGE_KEY_FORUM_IDS, forumIdsConnus);
        sauvegarderIdsStockes(STORAGE_KEY_TOPIC_IDS, topicIdsConnus);
      }
      return ajoute;
    }

    function scannerIdsForumDom() {
      extraireIdsDepuisHtml(document.documentElement?.innerHTML || '');
      try {
        const els = document.querySelectorAll('[onclick], a[href], [data-topic], [data-id]');
        for (const el of els) {
          const blob = [
            el.getAttribute('onclick') || '',
            el.getAttribute('href') || '',
            el.getAttribute('data-topic') || '',
            el.getAttribute('data-id') || ''
          ].join(' ');
          for (const m of blob.matchAll(/(\d{2,8})/g)) {
            if (/(?:topic|sujet|forum|get|lire|voir|ouvrir|xajax)/i.test(blob)) {
              topicIdsConnus.add(m[1]);
            }
          }
        }
        sauvegarderIdsStockes(STORAGE_KEY_TOPIC_IDS, topicIdsConnus);
      } catch (_) {}
    }


    const origOpen = XMLHttpRequest.prototype.open;
    const origSend = XMLHttpRequest.prototype.send;
    XMLHttpRequest.prototype.open = function (method, url, ...rest) {
      this._fzUrl = url;
      return origOpen.call(this, method, url, ...rest);
    };
    XMLHttpRequest.prototype.send = function (body, ...rest) {
      try {
        const s = typeof body === 'string' ? body : '';
        if (s.includes('callGetForum')) {
          for (const m of s.matchAll(/xajaxargs\[\]=(\d+)/g)) forumIdsConnus.add(m[1]);
          sauvegarderIdsStockes(STORAGE_KEY_FORUM_IDS, forumIdsConnus);
        }
        if (s.includes('callGetTopic')) {
          for (const m of s.matchAll(/xajaxargs\[\]=(\d+)/g)) topicIdsConnus.add(m[1]);
          sauvegarderIdsStockes(STORAGE_KEY_TOPIC_IDS, topicIdsConnus);
        }
      } catch (_) {}
      return origSend.call(this, body, ...rest);
    };

    function detecterPseudoPageProfil() {
      try {
        const params = new URLSearchParams(location.search);
        const p = params.get('Pseudo') || params.get('pseudo');
        if (p && p.trim()) return p.trim();
      } catch (_) {}
      if (/membre\.php/i.test(location.pathname)) {
        const titre = document.querySelector('#centre h1, #centre h2, .titre_membre, h1, h2');
        const m = (titre?.textContent || '').trim().match(/profil\s+(?:de\s+)?([^\s\n\r(]+)/i);
        if (m && m[1]) return m[1].trim();
      }
      return '';
    }

    async function fetchJson(url) {
      const r = await fetch(url, { credentials: 'same-origin', cache: 'no-store' });
      if (!r.ok) throw new Error('HTTP ' + r.status);
      return r.json();
    }

    async function getVersions() {
      if (listeVersionsCache && Array.isArray(listeVersionsCache.players) && listeVersionsCache.players.length) {
        return listeVersionsCache;
      }
      const data = await fetchJson(API);
      listeVersionsCache = data;
      return data;
    }

    async function getPlayersSnapshot(version) {
      if (cacheVersions.has(version)) return cacheVersions.get(version);
      const list = await fetchJson(API + 'players/?version=' + encodeURIComponent(version));
      const map = new Map();
      if (Array.isArray(list)) {
        list.forEach((j) => {
          if (j && j.id !== undefined) map.set(j.id, j);
        });
      }
      cacheVersions.set(version, map);
      return map;
    }

    function associerMouvements(mouvements) {
      const relier = (p, g, fort) => { p.lien = g; g.lien = p; p.fort = g.fort = fort; };
      const pertes = mouvements.filter((m) => m.tdc < 0);
      const miroir = (p, g) => g.tdc === -p.tdc && p.tro !== 0 && g.tro === -p.tro;
      pertes.forEach((p) => {
        const g = mouvements.filter((m) => miroir(p, m));
        if (g.length === 1 && pertes.filter((x) => miroir(x, g[0])).length === 1) relier(p, g[0], true);
      });
      pertes.filter((p) => !p.lien).forEach((p) => {
        const g = mouvements.filter((m) => !m.lien && m.tdc === -p.tdc);
        if (g.length === 1 && pertes.filter((x) => !x.lien && x.tdc === p.tdc).length === 1) relier(p, g[0], false);
      });
    }

    function parseDateFr(j, mo, a) {
      const jour = parseInt(j, 10);
      const mois = parseInt(mo, 10);
      let annee = parseInt(a, 10);
      if (annee < 100) annee += annee >= 70 ? 1900 : 2000;
      if (jour < 1 || jour > 31 || mois < 1 || mois > 12 || annee < 2000 || annee > 2100) return null;
      const d = new Date(annee, mois - 1, jour);
      return Number.isNaN(d.getTime()) ? null : {
        date: d,
        ms: d.getTime(),
        label: `${String(jour).padStart(2, '0')}/${String(mois).padStart(2, '0')}/${annee}`
      };
    }

    function dateBlocDansPlage(texteBloc, maxAgeJoursForum) {
      if (!maxAgeJoursForum || maxAgeJoursForum <= 0) {
        const m = String(texteBloc || '').match(/\b([0-2]?\d|3[01])[\/-](0?[1-9]|1[0-2])[\/-](\d{2,4})\b/);
        const p = m ? parseDateFr(m[1], m[2], m[3]) : null;
        return { ok: true, dateLabel: p ? p.label : '' };
      }
      const limiteMs = Date.now() - maxAgeJoursForum * 86400000;
      const datesDetectees = [];

      for (const m of String(texteBloc || '').matchAll(/\b([0-2]?\d|3[01])[\/-](0?[1-9]|1[0-2])[\/-](\d{2,4})\b/g)) {
        const p = parseDateFr(m[1], m[2], m[3]);
        if (p) datesDetectees.push(p);
      }

      for (const m of String(texteBloc || '').matchAll(/\b(20\d{2})-(0?[1-9]|1[0-2])-([0-2]?\d|3[01])\b/g)) {
        const p = parseDateFr(m[3], m[2], m[1]);
        if (p) datesDetectees.push(p);
      }

      if (!datesDetectees.length) {
        return { ok: true, dateLabel: '' };
      }

      datesDetectees.sort((a, b) => b.ms - a.ms);
      const plusRecente = datesDetectees[0];
      return {
        ok: plusRecente.ms >= limiteMs,
        dateLabel: plusRecente.label
      };
    }

    function ajouterArrivee(arrivees, j, mo, a, h, mi, maxAgeJours) {
      const an = String(a).length === 2 ? 2000 + Number(a) : Number(a);
      const heure = Number(h);
      const minute = Number(mi || 0);
      if (Number.isNaN(an) || Number.isNaN(heure) || heure < 0 || heure > 23) return;
      const d = new Date(an, Number(mo) - 1, Number(j), heure, minute, 0);
      if (Number.isNaN(d.getTime())) return;
      if (maxAgeJours > 0 && Date.now() - d.getTime() > maxAgeJours * 86400000) return;
      const cleMinute = Math.floor(d.getTime() / 60000);
      const jourFmt = `${String(j).padStart(2, '0')}/${String(mo).padStart(2, '0')}/${an}`;
      arrivees.set(cleMinute, { jour: jourFmt, h: heure, ts: d.getTime() });
    }

    // Extraction stricte des heures d'arrivée d'attaques de `pseudo` dans les rapports / lignes du forum
    function extraireArrivees(texte, pseudo, maxAgeJours, arrivees) {
      const t = String(texte || '').replace(/\s+/g, ' ');
      const p = String(pseudo).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const quand = '(\\d{1,2})[\\/-](\\d{1,2})[\\/-](\\d{4}|\\d{2})\\s*(?:à|a)?\\s*';

      const motifs = [
        // Rapport reçu : "20/10/22 13h33 Pseudo attaque votre..." / "... Pseudo vous a pris..." / "... Pseudo a volé..."
        new RegExp(quand + '(\\d{1,2})\\s*[h:]\\s*(\\d{2})\\s*(?:copy\\s*Afficher les options\\s*)?(?:\\[player\\])?' + p + '(?:\\[\\/player\\])?\\s*(?:attaque|attaquent|a\\s+attaqu[ée]|vous\\s+a\\s+pris|prend|a\\s+pris|pille|a\\s+pill[ée]|vol[ée]?|a\\s+vol[ée]|envahit|a\\s+envahi)', 'gi'),
        // Format "Vol par Pseudo : ..." ou "Soumission par Pseudo" précédé d'une date/heure
        new RegExp(quand + '(\\d{1,2})\\s*[h:]\\s*(\\d{2})[^\\d]{0,40}?(?:vol|pillage|attaque|soumission|prise)\\s+(?:de\\s+|par\\s+)(?:\\[player\\])?' + p + '(?:\\[\\/player\\])?', 'gi'),
        // Ligne de traceur / forum avec [p]Pseudo[/p]
        new RegExp(quand + '(\\d{1,2}):(\\d{2}):\\d{2}\\s*\\[p\\]' + p + '\\[\\/p\\][^\\[]*(?:\\[t\\][^\\[]*\\[\\/t\\])?[^\\[]{0,90}?\\(\\+', 'gi')
      ];

      for (const re of motifs) {
        for (const [, j, mo, a, h, mi] of t.matchAll(re)) {
          ajouterArrivee(arrivees, j, mo, a, h, mi, maxAgeJours);
        }
      }
    }

    function analyserTextesSurDocument(doc, pseudo, maxAgeJoursForum, resultats) {
      const cibleNorm = norm(pseudo);
      if (!cibleNorm || !doc) return;

      const motsIgnores = new Set([
        'osd', 'osl', 'tdp', 'armes', 'bouclier', 'va', 'vc', 'armee', 'armée',
        'mv', 'rc', 'tdc', 'cm²', 'cm2', 'trophees', 'trophées', 'forum', 'sujet',
        'page', 'taper', 'tape', 'tapé', 'attaque', 'attaques', 'attaqué', 'raid',
        'pillage', 'prise', 'prises', 'cible', 'cibles', 'contre', 'sur', 'avec',
        'dans', 'pour', 'par', 'les', 'des', 'une', 'est', 'sont', 'avoir', 'fait',
        'faire', 'rien', 'tout', 'tous', 'plus', 'moins', 'heure', 'heures', 'jour',
        'jours', 'aujourd', 'hui', 'hier', 'demain', 'le', 'la', 'du', 'de', 'au', 'aux',
        'fourmizzz', 'informations', 'alliance', 'etat', 'état', 'nombre', 'colonie',
        'localisation', 'distance', 'temps', 'trajet', 'score', 'classement', 'combat',
        'technologie', 'fourmiliere', 'fourmilière', 'troupes', 'defense', 'défense',
        'degats', 'dégâts', 'ennemie', 'ennemies', 'ennemi', 'victoire', 'defaite',
        'défaite', 'rebellion', 'rébellion', 'soumission', 'liberation', 'libération',
        'invasion', 'corbeille', 'butin', 'vol', 'chasse', 'dome', 'dôme', 'loge',
        'imperiale', 'impériale', 'house', 'terrain', 'nourriture', 'materiaux', 'matériaux',
        'jeunes', 'soldates', 'naines', 'elites', 'élites', 'tanks', 'tueuses', 'concierges',
        'artilleuses', 'arrivee', 'arrivée', 'depart', 'départ', 'note', 'br', 'lol', 'oui', 'non'
      ]);

      const addCible = (nomCible, poids = 1) => {
        const propre = String(nomCible || '').replace(/^[\s\[\]()«»"'.,:;!?-]+|[\s\[\]()«»"'.,:;!?-]+$/g, '').trim();
        if (!propre || norm(propre) === cibleNorm || propre.length < 2) return;
        if (motsIgnores.has(norm(propre))) return;
        if (/^\d+$/.test(propre)) return;
        resultats.cibles.set(propre, (resultats.cibles.get(propre) || 0) + poids);
      };

      const escapedPseudo = pseudo.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

      // Formulations variées d'action de `pseudo` (attaque, vol, pillage, soumission, prise, traceur)
      const verbesAction = `(?:attaque|attaquent|a\\s+attaqu[ée]|prend|a\\s+pris|pille|a\\s+pill[ée]|vol[ée]?|a\\s+vol[ée]|envahit|a\\s+envahi)`;
      const regexActionPseudo = new RegExp(
        `(?:(?:^|[\\s#:\\[\\]])(?:\\[player\\])?${escapedPseudo}(?:\\[\\/player\\])?\\s+${verbesAction}\\b|(?:vol|pillage|attaque|soumission|prise)\\s+(?:de\\s+|par\\s+)(?:\\[player\\])?${escapedPseudo}(?:\\[\\/player\\])?\\b|\\[p\\]${escapedPseudo}\\[\\/p\\])`,
        'i'
      );

      // Découpe le texte en blocs/segments d'action pour isoler ceux qui concernent `pseudo`
      const extraireSegmentsAction = (texteComplet) => {
        const morceaux = texteComplet
          .split(/(?=(?:#\d+\s*)?(?:\[[^\]]+\]\s*)?(?:\b(?:[0-2]?\d|3[01])[\/-](?:0?[1-9]|1[0-2])[\/-]\d{2,4}\b\s*(?:à|a)?\s*(?:\b([01]?\d|2[0-3])\s*(?:h|:)\s*([0-5]\d)(?::[0-5]\d)?\b\s*)?)?(?:(?:vol|pillage|attaque|soumission|prise)\s+(?:de\s+|par\s+)?|\[p\])?(?:\[player\])?[A-Za-z0-9_\-]{2,25}(?:\[\/player\])?(?:\[\/p\])?\s+(?:attaque|attaquent|a\s+attaqu[ée]|prend|a\s+pris|pille|a\s+pill[ée]|vol[ée]?|a\s+vol[ée]|envahit|a\s+envahi)\b)/i)
          .map((s) => String(s || '').replace(/\s+/g, ' ').trim())
          .filter(Boolean);

        const filtres = morceaux.filter((seg) => regexActionPseudo.test(seg));
        if (filtres.length) return filtres;
        return regexActionPseudo.test(texteComplet) ? [texteComplet.replace(/\s+/g, ' ').trim()] : [];
      };

      // Cible uniquement le conteneur principal du forum (#forum) si présent, sinon le document
      const forumRoot = doc.getElementById ? (doc.getElementById('forum') || doc.querySelector('#forum, .forum, .messages_forum')) : null;
      const scopeRoot = forumRoot || doc.body;
      if (!scopeRoot) return;

      const messages = [...scopeRoot.querySelectorAll('.messageForum, .message, .post, tr')];
      const sourcesTexte = messages.length ? messages : [scopeRoot];

      for (const el of sourcesTexte) {
        if (!el || (el.closest && el.closest('#fzProfiler, #fzTraceur, [data-fz-inspecteur="1"]'))) continue;
        const txtMsg = (el.textContent || '').replace(/\s+/g, ' ').trim();
        if (!txtMsg) continue;
        extraireArrivees(txtMsg, pseudo, maxAgeJoursForum, resultats.arrivees);
      }

      const zones = [...scopeRoot.querySelectorAll('.messageForum, .message, .contenu_conversation, .post, article, tr, li, p, div')];
      const lignesRetenues = [];
      const vusLignes = new Set();

      for (const z of zones) {
        if (z.closest && z.closest('#fzProfiler, #fzTraceur, #menu, #menu_horizontal, header, nav, [data-fz-inspecteur="1"]')) continue;
        if (z.tagName === 'DIV' && z.children.length > 8) continue;
        const txt = (z.textContent || '').replace(/\s+/g, ' ').trim();
        if (!txt || txt.length > 3000) continue;

        const segments = extraireSegmentsAction(txt);
        for (const seg of segments) {
          const court = seg.slice(0, 280).trim();
          if (!vusLignes.has(court)) {
            vusLignes.add(court);
            lignesRetenues.push({ txt: court, el: z });
          }
        }
      }

      for (const itemLigne of lignesRetenues) {
        const txt = itemLigne.txt;
        const elRef = itemLigne.el;
        const controleDate = dateBlocDansPlage(txt, maxAgeJoursForum);
        if (!controleDate.ok) {
          resultats.blocsIgnoresDate++;
          continue;
        }
        resultats.blocsRetenus++;
        const prefixDate = controleDate.dateLabel ? `[${controleDate.dateLabel}] ` : '';
        const pseudosExtrait = [];
        const addPseudoExtrait = (nomCible, poids = 1) => {
          const propre = String(nomCible || '').replace(/^[\s\[\]()«»"'.,:;!?-]+|[\s\[\]()«»"'.,:;!?-]+$/g, '').trim();
          if (!propre || norm(propre) === cibleNorm || propre.length < 2) return;
          if (motsIgnores.has(norm(propre))) return;
          if (/^\d+$/.test(propre)) return;
          if (!pseudosExtrait.some((p) => norm(p) === norm(propre))) {
            pseudosExtrait.push(propre);
          }
          addCible(propre, poids);
        };

        // Récupère l'auteur du message courant (ex. ludo38) si présent juste au-dessus du bloc
        let auteurPost = '';
        const msgBox = elRef && elRef.closest ? elRef.closest('.messageForum, .message, .post') : null;
        let prev = msgBox ? msgBox.previousElementSibling : null;
        while (prev && !auteurPost) {
          if (prev.matches && prev.matches('.auteurForum, .auteur, .author, .username, .membre')) {
            const aLien = prev.querySelector('a[href*="Pseudo="], a') || prev;
            const cand = (aLien.textContent || '').replace(/\s+/g, ' ').trim();
            if (cand && cand.length >= 2 && cand.length <= 25 && norm(cand) !== cibleNorm) {
              auteurPost = cand;
              break;
            }
          }
          if (prev.matches && prev.matches('.messageForum, .message, .post, h2')) break;
          prev = prev.previousElementSibling;
        }
        if (!auteurPost && msgBox) {
          const headerCandidates = [...msgBox.querySelectorAll('.pseudo, .auteur, .author, .username, .membre, a[href*="Pseudo="]')];
          for (const hc of headerCandidates) {
            const cand = (hc.textContent || '').replace(/\s+/g, ' ').trim();
            if (
              cand &&
              cand.length >= 2 &&
              cand.length <= 25 &&
              norm(cand) !== cibleNorm &&
              !/^(?:effacer|modifier|fourmizzz|indice|vous|votre|alliance|terrain|fourmiliere|fourmilière|dome|dôme|loge|copy|afficher les options|\d+)$/i.test(cand)
            ) {
              auteurPost = cand;
              break;
            }
          }
        }

        const estRapportRecu = /\battaqu[ée]?s?\s+votre\b/i.test(txt) || /\bvous\s+a\s+(?:pris|vol[ée]|pill[ée]|attaqu[ée])\b/i.test(txt);
        if (estRapportRecu) {
          addPseudoExtrait(auteurPost || 'Membre / Alliance', 2);
        } else if (auteurPost) {
          addPseudoExtrait(auteurPost, 1);
        }

        for (const m of txt.matchAll(/\[player\]([^\[\]]{2,25})\[\/player\]/gi)) {
          addPseudoExtrait(m[1], 2);
        }
        for (const m of txt.matchAll(/(?:attaque|attaquent|a\s+attaqu[ée]|prend|a\s+pris|pille|a\s+pill[ée]|vol[ée]?|a\s+vol[ée]|contre|chez|sur)\s+(?!votre\b|la\b|le\b|les\b|un\b|une\b|des\b|son\b|sa\b|ses\b|terrain\b|fourmiliere|fourmilière\b|loge\b|dome�|dôme�)([A-Za-z0-9_\-]{2,25})/gi)) {
          addPseudoExtrait(m[1], 1);
        }

        const tagPseudos = pseudosExtrait.length ? ` [Pseudos : ${pseudosExtrait.join(', ')}]` : '';
        resultats.extraits.push(prefixDate + txt + tagPseudos);

        // Si une date+heure figure sur l'extrait de `pseudo`, l'enregistrer aussi comme arrivée
        for (const m of txt.matchAll(/\b(\d{1,2})[\/-](\d{1,2})[\/-](\d{2,4})\s*(?:à|a)?\s*\b([01]?\d|2[0-3])\s*(?:h|:)\s*([0-5]\d)(?::[0-5]\d)?\b/gi)) {
          ajouterArrivee(resultats.arrivees, m[1], m[2], m[3], m[4], m[5], maxAgeJoursForum);
        }

        // Sinon, heure seule sur la ligne d'action de `pseudo`
        if (!/\b\d{1,2}[\/-]\d{1,2}[\/-]\d{2,4}\b/.test(txt)) {
          for (const m of txt.matchAll(/(?:à|a|vers)?\s*\b([01]?\d|2[0-3])\s*(?:h|:)\s*([0-5]\d)(?::[0-5]\d)?\b/gi)) {
            const h = parseInt(m[1], 10);
            if (!Number.isNaN(h) && h >= 0 && h <= 23) {
              resultats.heuresTdc.push({ h, poids: 1, source: 'page' });
            }
          }
        }
      }
    }

    async function extraireInfosPageOuverte(pseudo, utiliserPageOuverte = true, maxAgeJoursForum = 0) {
      const resultats = {
        cibles: new Map(),
        arrivees: new Map(),
        heuresTdc: [],
        extraits: [],
        blocsRetenus: 0,
        blocsIgnoresDate: 0,
        mouvementsSujetJoueur: 0
      };
      const cibleNorm = norm(pseudo);
      if (!cibleNorm || !utiliserPageOuverte) return resultats;

      analyserTextesSurDocument(document, pseudo, maxAgeJoursForum, resultats);
      return resultats;
    }

    function top3AvecPourcentages(mapOuCompteurs) {
      const entries = mapOuCompteurs instanceof Map
        ? [...mapOuCompteurs.entries()]
        : Object.entries(mapOuCompteurs || {});
      const total = entries.reduce((acc, [, v]) => acc + v, 0);
      if (!total) return { total: 0, items: [] };
      const sorted = entries
        .filter(([, v]) => v > 0)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 3)
        .map(([label, count]) => ({
          label,
          count,
          pct: Math.round((count / total) * 1000) / 10
        }));
      return { total, items: sorted };
    }


    async function analyserMembre(pseudo, heuresHistorique = 24, optionsSources = { traceur: true, page: true }, maxAgeJoursForum = 0, onProgress = null) {
      const pseudoClean = String(pseudo || '').trim();
      const cibleNorm = norm(pseudoClean);
      const utiliserTraceur = typeof optionsSources === 'boolean' ? optionsSources : Boolean(optionsSources?.traceur);
      const utiliserPage = typeof optionsSources === 'boolean' ? true : Boolean(optionsSources?.page);

      const pageData = await extraireInfosPageOuverte(pseudoClean, utiliserPage, maxAgeJoursForum);

      const ciblesMap = new Map(pageData.cibles);
      const heuresMouvTdc = [...pageData.heuresTdc];
      // Heures combinées (Page ouverte + Traceur) sur base de tranches d'1 heure
      const heuresArriveesUnifiees = [];
      for (const x of pageData.arrivees.values()) {
        if (typeof x.h === 'number' && !Number.isNaN(x.h)) {
          heuresArriveesUnifiees.push({ h: x.h, poids: 1, jour: x.jour, source: 'page' });
        }
      }

      let joueurActuel = null;
      let totalMouvementsReleves = 0;
      let prisesEffectuees = 0;
      let traceurUtilise = false;
      let avertissement = '';

      if (!utiliserTraceur && !utiliserPage) {
        avertissement = 'Coche « Utiliser Traceur », « Utiliser page ouverte » ou les deux.';
      }

      if (utiliserTraceur) {
        try {
          const versionsData = await getVersions();
          const liste = Array.isArray(versionsData?.players) ? versionsData.players : [];
          if (!liste.length) {
            avertissement = 'Aucun export Traceur disponible.';
          } else {
            traceurUtilise = true;
            const derniereSnap = await getPlayersSnapshot(liste[0]);
            for (const j of derniereSnap.values()) {
              if (norm(j.pseudo) === cibleNorm) {
                joueurActuel = j;
                break;
              }
            }

            const cibleMs = toDate(liste[0]).getTime() - Number(heuresHistorique || 24) * 3600000;
            let idxFin = liste.findIndex((v) => toDate(v).getTime() <= cibleMs);
            if (idxFin < 0) idxFin = Math.min(liste.length - 1, 72);
            const periode = liste.slice(0, idxFin + 1).reverse();

            let avant = await getPlayersSnapshot(periode[0]);
            for (let i = 1; i < periode.length; i++) {
              if (typeof onProgress === 'function') {
                onProgress(`Analyse Traceur ${i}/${periode.length - 1}…`);
              }
              const apres = await getPlayersSnapshot(periode[i]);
              const mouvements = [];
              apres.forEach((j, id) => {
                const a = avant.get(id);
                if (!a) return;
                const tdc = (j.field || 0) - (a.field || 0);
                const tro = (j.trophyScore || 0) - (a.trophyScore || 0);
                if (tdc || tro || j.alliance !== a.alliance || j.onHoliday !== a.onHoliday || j.isBanned !== a.isBanned) {
                  mouvements.push({ j, a, tdc, tro, version: periode[i] });
                }
              });
              associerMouvements(mouvements);

              const hParis = heureParisInt(periode[i]);

              for (const m of mouvements) {
                if (norm(m.j?.pseudo) !== cibleNorm) continue;
                if (m.tdc > 0) {
                  totalMouvementsReleves++;
                  heuresMouvTdc.push({ h: hParis, poids: 1, source: 'traceur' });
                  heuresArriveesUnifiees.push({ h: hParis, poids: 1, jour: m.version ? `${m.version.slice(6,8)}/${m.version.slice(4,6)}/${m.version.slice(0,4)}` : '', source: 'traceur' });
                  if (m.lien && m.lien.j) {
                    const adversaire = m.lien.j.pseudo || 'Inconnu';
                    prisesEffectuees++;
                    ciblesMap.set(adversaire, (ciblesMap.get(adversaire) || 0) + 1);
                  }
                }
              }

              avant = apres;
            }
          }
        } catch (err) {
          avertissement = 'Traceur indisponible (' + err.message + ').';
        }
      }

      const pageUtilisee = utiliserPage && (pageData.blocsRetenus > 0 || pageData.cibles.size > 0 || pageData.heuresTdc.length > 0 || pageData.arrivees.size > 0);
      let sourceLabel = 'Aucune source';
      if (traceurUtilise && pageUtilisee) sourceLabel = 'Traceur + Page ouverte';
      else if (traceurUtilise) sourceLabel = 'Traceur uniquement';
      else if (pageUtilisee || utiliserPage) sourceLabel = 'Page ouverte uniquement';

      if (ciblesMap.size === 0 && (pageData.mouvementsSujetJoueur || 0) > 0) {
        ciblesMap.set('Vous / Alliance', pageData.mouvementsSujetJoueur);
      }
      const topCibles = top3AvecPourcentages(ciblesMap);
      const toutesCibles = [...ciblesMap.entries()]
        .filter(([, v]) => v > 0)
        .sort((a, b) => b[1] - a[1])
        .map(([label, count]) => ({
          label,
          count,
          pct: topCibles.total ? Math.round((count / topCibles.total) * 1000) / 10 : 0
        }));
      // Statistiques horaires communes (arrivées page/traceur + prises TDC+) regroupées par créneau de 2 h
      const slots2h = TRANCHES_2H.map(([hStart, hEnd, libelle]) => ({
        hStart,
        hEnd,
        labelBase: libelle,
        count: 0,
        jours: new Set(),
        sources: new Set()
      }));

      const ajouterEvenementHoraire = (h, poids = 1, jour = '', source = '') => {
        if (typeof h !== 'number' || Number.isNaN(h)) return;
        const idx = tranche2hIndex(h);
        const slot = slots2h[idx];
        slot.count += poids || 1;
        if (jour) slot.jours.add(jour);
        if (source) slot.sources.add(source);
      };

      for (const x of heuresArriveesUnifiees) {
        ajouterEvenementHoraire(x.h, x.poids || 1, x.jour || '', x.source || '');
      }
      for (const x of heuresMouvTdc) {
        ajouterEvenementHoraire(x.h, x.poids || 1, x.jour || '', x.source || '');
      }

      const totalStatsCommunes = slots2h.reduce((acc, s) => acc + s.count, 0);
      const topStatsCommunes = {
        total: totalStatsCommunes,
        items: slots2h
          .filter((s) => s.count > 0)
          .map((s) => ({
            label: s.labelBase,
            count: s.count,
            pct: totalStatsCommunes ? Math.round((s.count / totalStatsCommunes) * 1000) / 10 : 0
          }))
          .sort((a, b) => b.count - a.count)
          .slice(0, 3)
      };

      const topCreneauxTdc = topStatsCommunes;
      const topArrivees = topStatsCommunes;

      const nbJoursTraceur = Math.max(1, Math.round((Number(heuresHistorique) || 24) / 24));
      const dureeLabel = heuresHistorique % 24 === 0 ? `${nbJoursTraceur}j` : `${heuresHistorique}h`;

      const fmtLignesTop = (topObj, videMsg) => topObj.items.length
        ? topObj.items.map((it, idx) => `${idx + 1}. [b]${it.label}[/b] → [color=#8b1e1e][b]${it.pct}%[/b][/color] [i](${it.count})[/i]`).join('\n')
        : `[i]${videMsg}[/i]`;

      const texteGuerre = [
        `[b][color=#5d3d14][player]${pseudoClean}[/player]${joueurActuel?.alliance ? ' [' + joueurActuel.alliance + ']' : ''}[/color][/b]`,
        ``,
        `[b][color=#2f5d1c]🎯 Cibles[/color][/b]`,
        fmtLignesTop(topCibles, 'Aucune cible'),
        ``,
        `[b][color=#1f4e78]🕒 Créneaux (2h)[/color][/b]`,
        fmtLignesTop(topStatsCommunes, 'Aucun créneau')
      ].join('\n');

      return {
        pseudo: pseudoClean,
        joueurActuel,
        heuresHistorique,
        sourceLabel,
        traceurUtilise,
        forumUtilise: pageUtilisee,
        pageUtilisee,
        totalMouvementsReleves,
        prisesEffectuees,
        topCibles,
        toutesCibles,
        topStatsCommunes,
        topCreneauxTdc,
        topArrivees,
        extraitsForum: pageData.extraits,
        topicsFouilles: 0,
        blocsRetenus: pageData.blocsRetenus,
        blocsIgnoresDate: pageData.blocsIgnoresDate,
        avertissement,
        texteGuerre
      };
    }

    window.fzProfilerApi = { analyserMembre, extraireInfosPageOuverte };

    const SVG_ENQUETEUR = `
      <svg viewBox="0 0 32 32" width="18" height="18" style="display:block" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
        <path d="M5 13h22"/>
        <path d="M9 13l2.5-6.5h9L23 13"/>
        <circle cx="11.5" cy="18.5" r="3.5"/>
        <circle cx="20.5" cy="18.5" r="3.5"/>
        <path d="M15 18.5h2"/>
        <path d="M10 25.5c1.8-1.5 4-2 6-2s4.2.5 6 2"/>
      </svg>
    `;

    const hote = document.createElement('div');
    hote.id = 'fzProfiler';
    hote.hidden = true;
    hote.style.cssText = 'position:fixed;inset:0;z-index:2147483645;background:rgba(0,0,0,.38);font-family:Arial,sans-serif;text-align:left';

    const shadow = hote.attachShadow({ mode: 'open' });
    shadow.innerHTML = `
      <style>
        ${fzCssFenetres({ shadow: true })}
        .wrap {
          top: 48px;
          max-width: 700px;
          height: auto;
          max-height: calc(100vh - 64px);
          max-height: calc(100dvh - 64px);
        }
        .badge-src {
          display: inline-block; padding: 2px 8px; border-radius: 999px;
          font-size: 11px; font-weight: 700; background: #fff4d9; color: #5d3d14;
          border: 1px solid var(--fz-bordure);
        }
        .body { display: grid; gap: 10px; }
        .controls { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; }
        .input-wrap { position: relative; flex: 1 1 200px; min-width: 0; display: flex; }
        .input-wrap input[type="text"] { width: 100%; min-width: 0; height: 38px; font-size: 14px; }
        .suggest-list {
          position: absolute; top: 100%; left: 0; right: 0; z-index: 20;
          margin-top: 2px; background: #fff8e7; border: 1px solid var(--fz-bordure);
          border-radius: 8px; box-shadow: 0 6px 16px rgba(0,0,0,.3);
          max-height: 240px; overflow-y: auto;
        }
        .suggest-item {
          padding: 7px 10px; font-size: 13px; cursor: pointer;
          display: flex; justify-content: space-between; align-items: center; gap: 8px;
          border-bottom: 1px solid rgba(136,96,44,.18);
        }
        .suggest-item:last-child { border-bottom: none; }
        .suggest-item:hover { background: #f3dba3; }
        .options-grid {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(min(100%, 230px), 1fr));
          gap: 8px;
        }
        .opt-pair {
          display: flex;
          align-items: center;
          justify-content: space-between;
          flex-wrap: wrap;
          gap: 8px;
          padding: 6px 8px;
          border-radius: 9px;
          background: rgba(255,244,217,.45);
          border: 1px solid rgba(136,96,44,.35);
        }
        .opt-pair select {
          padding: 5px 8px;
          font-size: 12px;
          height: 32px;
        }
        .chk {
          display: inline-flex;
          align-items: center;
          gap: 7px;
          font-size: 12px;
          font-weight: 700;
          color: var(--fz-texte);
          cursor: pointer;
          user-select: none;
          margin: 0;
          min-height: 30px;
        }
        .chk input[type="checkbox"] {
          appearance: none;
          -webkit-appearance: none;
          position: relative;
          flex: 0 0 18px;
          width: 18px;
          height: 18px;
          margin: 0;
          padding: 0;
          border: 1.5px solid #6b491c;
          border-radius: 5px;
          background: #fff8e7;
          cursor: pointer;
        }
        .chk input[type="checkbox"]:checked {
          background: #4e8f35;
          border-color: #2f5d1c;
        }
        .chk input[type="checkbox"]:checked::after {
          content: "";
          position: absolute;
          left: 5px;
          top: 1.5px;
          width: 5px;
          height: 9.5px;
          border: solid #ffffff;
          border-width: 0 2.2px 2.2px 0;
          transform: rotate(42deg);
        }
        .card {
          background: var(--fz-gradient-carte); border: 1px solid var(--fz-bordure-carte);
          border-radius: var(--fz-rayon-carte); padding: 10px; display: grid; gap: 6px;
          box-shadow: var(--fz-ombre-relief); min-width: 0;
        }
        .card h4 { margin: 0 0 4px; font-size: 13px; text-transform: uppercase; color: #5d3d14; display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 8px; }
        .row { display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 6px; padding: 5px 7px; background: rgba(255,244,217,.55); border-radius: 6px; }
        .pct { font-weight: 700; color: #7a3b00; }
        .blocs-trigger {
          all: unset;
          cursor: pointer;
          text-decoration: underline;
          font-weight: 700;
          color: #5d3d14;
          display: inline-flex;
          align-items: center;
          gap: 4px;
        }
        .blocs-trigger:hover { color: var(--fz-texte); }
        .blocs-menu {
          margin-top: 6px;
          display: grid;
          gap: 5px;
          max-height: 240px;
          overflow: auto;
          padding: 8px;
          background: rgba(255,248,231,.82);
          border: 1px solid var(--fz-bordure);
          border-radius: 10px;
          box-shadow: var(--fz-ombre-creuse);
        }
        .blocs-menu[hidden] { display: none !important; }
        .blocs-item {
          font-size: 12px;
          padding: 5px 8px;
          background: rgba(255,255,255,.72);
          border: 1px solid rgba(136,96,44,.25);
          border-radius: 7px;
          overflow-wrap: anywhere;
        }
        .warn { color: var(--fz-alerte); font-weight: 600; font-size: 12px; }
        .muted { color: var(--fz-texte-secondaire); font-size: 12px; }
        @media (max-width: 650px) {
          .wrap {
            top: 6px !important;
            max-height: calc(100vh - 12px) !important;
            max-height: calc(100dvh - 12px) !important;
          }
          .controls #p_run { flex: 1 1 100%; }
          .input-wrap input[type="text"] { font-size: 15px; }
        }
      </style>
      <div class="fz-panneau fz-panneau-auto wrap" id="p_wrap">
        <div class="fz-entete">
          <strong class="fz-titre">${SVG_ENQUETEUR}<span>Profiler · Habitudes &amp; Guerre</span></strong>
          <button type="button" class="fz-bouton fz-fermer" id="p_close">Fermer</button>
        </div>
        <div class="fz-corps body">
          <div style="display:flex;gap:6px">
            <button type="button" class="fz-bouton" id="p_vers_traceur" style="flex:1">Traceur</button>
            <button type="button" class="fz-bouton actif" style="flex:1">Profiler</button>
          </div>
          <div class="controls">
            <div class="input-wrap">
              <input type="text" id="p_pseudo" autocomplete="off" placeholder="Pseudo du membre à profiler…" />
              <div class="suggest-list" id="p_suggest" hidden></div>
            </div>
            <button type="button" class="fz-bouton fz-bouton-primaire" id="p_run">Analyser</button>
          </div>
          <div id="p_status" class="muted">Saisis un pseudo pour croiser Traceur + forum.</div>
          <div class="options-grid">
            <div class="opt-pair">
              <label class="chk">
                <input type="checkbox" id="p_use_traceur" checked />
                <span>Utiliser Traceur</span>
              </label>
              <select id="p_periode" title="Période Traceur">
                <option value="24" selected>Traceur 1j</option>
                <option value="48">Traceur 2j</option>
                <option value="72">Traceur 3j</option>
              </select>
            </div>
            <div class="opt-pair">
              <label class="chk">
                <input type="checkbox" id="p_use_page" checked />
                <span>Utiliser page ouverte</span>
              </label>
              <select id="p_forum_age" title="Ancienneté max des attaques prises en compte sur la page">
                <option value="7">7 jours</option>
                <option value="14">14 jours</option>
                <option value="30">30 jours</option>
                <option value="90">90 jours</option>
                <option value="0" selected>Toutes dates</option>
              </select>
            </div>
          </div>
          <div id="p_warn" class="warn"></div>
          <div id="p_results"></div>
          <div class="card">
            <h4>Bloc prêt pour sujet de guerre</h4>
            <textarea id="p_export" class="fz-saisie" placeholder="Le texte du sujet guerre avec les habitudes apparaîtra ici…"></textarea>
            <div class="fz-actions" style="margin:0">
              <button type="button" class="fz-bouton" id="p_copy">Copier le texte</button>
            </div>
          </div>
        </div>
      </div>
    `;

    document.body.appendChild(hote);
    const $p = (id) => shadow.getElementById(id);

    let ouvertDepuisMs = 0;

    function fermer() {
      if (Date.now() - ouvertDepuisMs < 250) return;
      hote.hidden = true;
    }

    function ajusterPositionSousBandeau() {
      const wrapEl = $p('p_wrap');
      if (!wrapEl) return;
      let basBandeau = 0;
      const candidats = [
        document.getElementById('menuAlliance'),
        document.getElementById('menu_horizontal'),
        document.getElementById('menu'),
        document.getElementById('haut'),
        document.querySelector('header')
      ];
      for (const el of candidats) {
        if (!el || !el.getBoundingClientRect) continue;
        const r = el.getBoundingClientRect();
        if (r.height > 0 && r.top >= -20 && r.bottom > basBandeau && r.bottom < window.innerHeight * 0.65) {
          basBandeau = Math.max(basBandeau, r.bottom);
        }
      }
      const topPx = window.innerWidth <= 650 ? 6 : Math.max(12, Math.min(basBandeau > 0 ? Math.round(basBandeau + 8) : 48, Math.round(window.innerHeight * 0.22)));
      wrapEl.style.top = `${topPx}px`;
      wrapEl.style.maxHeight = `calc(100vh - ${topPx + 12}px)`;
    }

    function ouvrir(pseudoInitial = '') {
      ouvertDepuisMs = Date.now();
      hote.hidden = false;
      ajusterPositionSousBandeau();
      scannerIdsForumDom();
      const pseudoCible = pseudoInitial || detecterPseudoPageProfil();
      if (pseudoCible) {
        $p('p_pseudo').value = pseudoCible;
        lancerAnalyse();
      } else {
        setTimeout(() => $p('p_pseudo')?.focus(), 50);
      }
    }

    $p('p_wrap').addEventListener('click', (e) => {
      e.stopPropagation();
    });
    hote.addEventListener('click', (e) => {
      if (e.target === hote) fermer();
    });
    $p('p_close').addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      ouvertDepuisMs = 0;
      fermer();
    });

    function renderBlocClassement(titre, dataObj, videTexte) {
      if (!dataObj || !dataObj.items.length) {
        return `<div class="card"><h4>${titre}</h4><div class="muted">${videTexte}</div></div>`;
      }
      const rows = dataObj.items.map((it, idx) =>
        `<div class="row"><span><b>#${idx + 1}</b> ${it.label} <small class="muted">(${it.count})</small></span><span class="pct">${it.pct}%</span></div>`
      ).join('');
      return `<div class="card"><h4>${titre} <small class="muted">(total : ${dataObj.total})</small></h4>${rows}</div>`;
    }

    async function lancerAnalyse() {
      const pseudo = $p('p_pseudo').value.trim();
      if (!pseudo) {
        $p('p_status').textContent = 'Merci d’indiquer un pseudo.';
        return;
      }
      const heures = parseInt($p('p_periode').value, 10) || 24;
      const utiliserTraceur = Boolean($p('p_use_traceur')?.checked);
      const utiliserPage = Boolean($p('p_use_page')?.checked);
      const maxAgeJoursForum = parseInt($p('p_forum_age')?.value ?? '0', 10);
      $p('p_warn').textContent = '';
      $p('p_results').innerHTML = '';
      $p('p_status').textContent = `Analyse de ${pseudo} en cours…`;

      let res;
      try {
        res = await analyserMembre(pseudo, heures, { traceur: utiliserTraceur, page: utiliserPage }, maxAgeJoursForum, (msg) => {
          $p('p_status').textContent = msg;
        });
      } catch (err) {
        $p('p_warn').textContent = 'Erreur pendant l’analyse : ' + (err && err.message ? err.message : String(err));
        $p('p_status').textContent = 'Analyse interrompue.';
        return;
      }

      if (res.avertissement) {
        $p('p_warn').textContent = res.avertissement;
      }

      try {
        const allianceTxt = res.joueurActuel?.alliance ? `[${res.joueurActuel.alliance}]` : '(alliance inconnue)';
        const tdcTxt = res.joueurActuel?.field !== undefined
          ? `${Number(res.joueurActuel.field).toLocaleString('fr-FR')} cm²`
          : 'TDC non trouvé';

        const resumeHtml = `
          <div class="card">
            <h4>
              <span>Fiche membre : ${res.pseudo} ${allianceTxt}</span>
              <span class="badge-src">Sources : ${res.sourceLabel}</span>
            </h4>
            <div class="muted">Terrain actuel : <b>${tdcTxt}</b> · Prises TDC (+) relevées : <b>${res.totalMouvementsReleves}</b></div>
            <div class="muted">
              Page ouverte :
              <button type="button" id="p_toggle_blocs" class="blocs-trigger" aria-expanded="false">
                <span id="p_toggle_blocs_arrow">▸</span>
                <span>${res.blocsRetenus} attaque(s) retenue(s)</span>
              </button>
              ${res.blocsIgnoresDate > 0 ? ` · <b>${res.blocsIgnoresDate}</b> ignorée(s) (hors plage date)` : ''}
            </div>
            <div id="p_blocs_detail" class="blocs-menu" hidden>
              ${res.extraitsForum.length
                ? res.extraitsForum.map((x, idx) => `<div class="blocs-item"><b>#${idx + 1}</b> ${x}</div>`).join('')
                : `<div class="muted">Aucun extrait détaillé disponible pour ces blocs.</div>`
              }
            </div>
          </div>
        `;

        const top3Joueurs = (res.topCibles && res.topCibles.items ? res.topCibles.items : []).slice(0, 3);
        const ciblesCardHtml = top3Joueurs.length
          ? `<div class="card">
              <h4>
                <span>Top 3 joueurs</span>
                <small class="muted">total ${res.topCibles.total}</small>
              </h4>
              ${top3Joueurs.map((it, idx) => `<div class="row"><span><b>#${idx + 1}</b> ${it.label} <small class="muted">(${it.count})</small></span><span class="pct">${it.pct}%</span></div>`).join('')}
            </div>`
          : `<div class="card"><h4>Top 3 joueurs</h4><div class="muted">Aucune cible identifiée sur la période.</div></div>`;

        $p('p_results').innerHTML =
          resumeHtml +
          ciblesCardHtml +
          renderBlocClassement('Top 3 créneaux communs (2 h · arrivées + TDC+)', res.topStatsCommunes, 'Aucune donnée horaire relevée sur la période.');

        const btnToggleBlocs = shadow.getElementById('p_toggle_blocs');
        const arrowBlocs = shadow.getElementById('p_toggle_blocs_arrow');
        const boxBlocs = shadow.getElementById('p_blocs_detail');
        if (btnToggleBlocs && boxBlocs) {
          boxBlocs.hidden = true;
          btnToggleBlocs.setAttribute('aria-expanded', 'false');
          btnToggleBlocs.addEventListener('click', (e) => {
            e.preventDefault();
            e.stopPropagation();
            const nextHidden = !boxBlocs.hidden;
            boxBlocs.hidden = nextHidden;
            btnToggleBlocs.setAttribute('aria-expanded', String(!nextHidden));
            if (arrowBlocs) arrowBlocs.textContent = nextHidden ? '▸' : '▾';
          });
        }

        const btnToggleCibles = shadow.getElementById('p_toggle_cibles');
        const boxCibles = shadow.getElementById('p_cibles_detail');
        if (btnToggleCibles && boxCibles) {
          btnToggleCibles.addEventListener('click', (e) => {
            e.preventDefault();
            e.stopPropagation();
            boxCibles.hidden = !boxCibles.hidden;
          });
        }

        $p('p_export').value = res.texteGuerre;
        $p('p_status').textContent = `Analyse terminée pour ${res.pseudo} (${heures} h · ${res.sourceLabel}).`;
      } catch (errRender) {
        $p('p_warn').textContent = 'Erreur affichage : ' + (errRender && errRender.message ? errRender.message : String(errRender));
        $p('p_status').textContent = 'Erreur d’affichage.';
      }
    }

    let timerSuggest = null;
    let pseudoVientDetreValide = false;

    function cacherSuggestions() {
      clearTimeout(timerSuggest);
      const box = $p('p_suggest');
      if (box) {
        box.hidden = true;
        box.innerHTML = '';
      }
    }

    async function mettreAJourSuggestions() {
      if (pseudoVientDetreValide) {
        cacherSuggestions();
        return;
      }
      const qRaw = ($p('p_pseudo')?.value || '').trim();
      const q = norm(qRaw);
      const box = $p('p_suggest');
      if (!box) return;
      if (q.length < 2) {
        cacherSuggestions();
        return;
      }
      try {
        const versionsData = await getVersions();
        const derniereVersion = versionsData?.players?.[0];
        if (!derniereVersion) return;
        const snap = await getPlayersSnapshot(derniereVersion);
        const matches = [];
        for (const j of snap.values()) {
          if (!j || !j.pseudo) continue;
          const pNorm = norm(j.pseudo);
          if (pNorm.includes(q)) {
            matches.push({
              pseudo: String(j.pseudo),
              alliance: j.alliance || '',
              field: Number(j.field || 0),
              starts: pNorm.startsWith(q) ? 1 : 0
            });
          }
        }
        matches.sort((a, b) => (b.starts - a.starts) || (b.field - a.field) || a.pseudo.localeCompare(b.pseudo));
        const top8 = matches.slice(0, 8);
        if (!top8.length) {
          cacherSuggestions();
          return;
        }
        box.innerHTML = top8.map((m) =>
          `<div class="suggest-item" data-pseudo="${m.pseudo.replace(/"/g, '&quot;')}">
            <span><b>${m.pseudo}</b> ${m.alliance ? `<small class="muted">[${m.alliance}]</small>` : ''}</span>
            <small class="muted">${Math.round(m.field / 1e9 * 10) / 10 >= 1 ? `${Math.round(m.field / 1e9 * 10) / 10}G` : `${Math.round(m.field / 1e6)}M`}</small>
          </div>`
        ).join('');
        box.hidden = false;
        box.querySelectorAll('.suggest-item').forEach((el) => {
          const validerChoix = (ev) => {
            ev.preventDefault();
            ev.stopPropagation();
            const etatTraceurAvant = Boolean($p('p_use_traceur')?.checked);
            const etatPageAvant = Boolean($p('p_use_page')?.checked);
            const choisi = el.getAttribute('data-pseudo') || '';
            pseudoVientDetreValide = true;
            $p('p_pseudo').value = choisi;
            cacherSuggestions();
            if ($p('p_use_traceur')) $p('p_use_traceur').checked = etatTraceurAvant;
            if ($p('p_use_page')) $p('p_use_page').checked = etatPageAvant;
          };
          el.addEventListener('pointerdown', validerChoix);
          el.addEventListener('click', validerChoix);
        });
      } catch (_) {}
    }

    $p('p_pseudo').addEventListener('input', () => {
      pseudoVientDetreValide = false;
      clearTimeout(timerSuggest);
      timerSuggest = setTimeout(mettreAJourSuggestions, 120);
    });
    $p('p_pseudo').addEventListener('focus', () => {
      if (!pseudoVientDetreValide && ($p('p_pseudo')?.value || '').trim().length >= 2) {
        mettreAJourSuggestions();
      }
    });
    $p('p_wrap').addEventListener('click', (e) => {
      if (!e.target.closest || (!e.target.closest('.input-wrap'))) {
        const box = $p('p_suggest');
        if (box) box.hidden = true;
      }
    });

    $p('p_run').addEventListener('click', () => {
      const box = $p('p_suggest');
      if (box) box.hidden = true;
      lancerAnalyse();
    });
    $p('p_pseudo').addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        const box = $p('p_suggest');
        if (box) box.hidden = true;
        lancerAnalyse();
      }
    });

    $p('p_copy').addEventListener('click', async () => {
      const txt = $p('p_export').value;
      if (!txt) return;
      if (await fzCopier(txt)) {
        $p('p_status').textContent = 'Texte du sujet guerre copié dans le presse-papiers ✓';
      } else {
        $p('p_export').select();
        $p('p_status').textContent = 'Copie automatique impossible : le texte est sélectionné, copie-le à la main.';
      }
    });

    ESPIONNAGE.profiler = { ouvrir, fermer: () => { hote.hidden = true; } };
    $p('p_vers_traceur').style.display = ESPIONNAGE.traceur ? '' : 'none';
    $p('p_vers_traceur').addEventListener('click', (e) => {
      e.stopPropagation();
      hote.hidden = true;
      ESPIONNAGE.traceur.ouvrir();
    });

    scannerIdsForumDom();
    setInterval(scannerIdsForumDom, 2000);
    window.addEventListener('resize', () => { if (!hote.hidden) ajusterPositionSousBandeau(); });

    // Ancien bouton flottant « Profiler » supprimé : l'accès se fait par Communauté → Traceur → onglet Profiler.
    const ancienBouton = document.getElementById('fz-profiler-btn');
    if (ancienBouton) ancienBouton.remove();
  }); // fin MODULE PROFILER

// Entrée « Traceur » du menu Communauté (présente si Traceur ou Profiler est activé).
(function () {
  const ICONE = '<svg viewBox="0 0 64 64" width="36" height="36" style="display:block;margin:0 auto" fill="none" stroke="#fff" stroke-linecap="round" stroke-linejoin="round"><circle cx="27" cy="27" r="23" stroke-width="4"/><path d="M45 45L59 59" stroke-width="8"/><g fill="#fff" stroke="none"><circle cx="27" cy="17" r="4.5"/><ellipse cx="27" cy="26" rx="3" ry="4.5"/><ellipse cx="27" cy="38" rx="5.5" ry="7.5"/></g><path stroke-width="2" d="M25 14L21 9L16 10M29 14L33 9L38 10M25 24L18 20L14 14M29 24L36 20L40 14M24 27L16 28L11 25M30 27L38 28L43 25M25 29L18 35L16 43M29 29L36 35L38 43"/></svg>';

  if (ESPIONNAGE.traceur) ESPIONNAGE.traceur.majOnglets();
  if (!ESPIONNAGE.traceur && !ESPIONNAGE.profiler) return;

  function basculer() {
    const t = ESPIONNAGE.traceur, p = ESPIONNAGE.profiler;
    if (p) p.fermer();
    if (t) t.ouvrir(); else p.ouvrir();
  }
  function ajouterAuMenu() {
    if (document.getElementById('entreeEspionnage')) return;
    const menu = document.getElementById('menuCommunaute');
    const forum = menu && menu.querySelector('a.boutonForum');
    if (!forum) return;
    const li = forum.closest('li').cloneNode(true);
    li.id = 'entreeEspionnage';
    const a = li.querySelector('a');
    a.href = '#';
    a.removeAttribute('target');
    const icone = a.querySelector('span');
    const image = 'data:image/svg+xml,' + encodeURIComponent(ICONE.replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" '));
    icone.style.setProperty('background', 'url("' + image + '") center / contain no-repeat', 'important');
    icone.style.transform = 'scale(1.25)';
    a.textContent = '';
    a.append(icone, 'Traceur');
    // La fermeture du menu est gérée par le bloc BANDEAU (début du script).
    a.addEventListener('click', (e) => { e.preventDefault(); e.stopPropagation(); basculer(); });
    menu.append(li);
  }
  ajouterAuMenu();
  new MutationObserver(ajouterAuMenu).observe(document.body, { childList: true, subtree: true });
})();

/* ══════════════════════════════════════════════════════════════════════
   MODULE TABLEAU-BORD — En cours dans la boîte « Compte + »
   ══════════════════════════════════════════════════════════════════════ */
lancer('TABLEAU-BORD', function () {
    'use strict';

    var SELECTEUR_TITRE_CP = '#boiteComptePlus > div.titre_colonne_cliquable:nth-of-type(1)';
    var SELECTEUR_CONTENU = '#boiteComptePlus > div.contenu_boite_compte_plus:nth-of-type(2)';
    var STORAGE_KEY = 'fz_cp_reel_v4';
    var LIGNES = ['ponte', 'construction', 'recherche', 'chasse', 'attaque', 'convoi'];

    var DEFAUT = {
        ts: 0,
        lignes: {
            ponte:        { detailHtml: '<i>Aucune ponte</i>',        tempsText: '', finTs: 0, entries: [] },
            construction: { detailHtml: '<i>Aucune construction</i>', tempsText: '', finTs: 0, entries: [] },
            recherche:    { detailHtml: '<i>Aucune recherche</i>',    tempsText: '', finTs: 0, entries: [] },
            chasse:       { detailHtml: '<i>Aucune chasse</i>',       tempsText: '', finTs: 0, entries: [] },
            attaque:      { detailHtml: '<i>Aucune attaque</i>',      tempsText: '', finTs: 0, entries: [] },
            convoi:       { detailHtml: '<i>Aucun convoi</i>',        tempsText: '', finTs: 0, entries: [] }
        }
    };

    var popupEl = null;
    var cible = document; // document lu par les extracteurs (la page courante, ou une page récupérée en arrière-plan)
    var hideTimeout = null;

    function clonerDefaut() {
        return JSON.parse(JSON.stringify(DEFAUT));
    }

    function nettoyerEntries(key, info) {
        if (!info) return;
        if (key === 'ponte' || key === 'construction' || key === 'recherche') {
            if (Array.isArray(info.entries) && info.entries.length > 1) {
                info.entries = info.entries[0] ? [info.entries[0]] : [];
            }
        }
    }

    function lireCache() {
        try {
            var raw = localStorage.getItem(STORAGE_KEY);
            if (!raw) return clonerDefaut();
            var p = JSON.parse(raw);
            var merged = { ts: p.ts || 0, lignes: {} };
            for (var i = 0; i < LIGNES.length; i++) {
                var k = LIGNES[i];
                merged.lignes[k] = Object.assign({}, clonerDefaut().lignes[k], (p.lignes && p.lignes[k]) || {});
                nettoyerEntries(k, merged.lignes[k]);
            }
            return merged;
        } catch (e) {
            return clonerDefaut();
        }
    }

    function sauverCache(data) {
        try {
            for (var i = 0; i < LIGNES.length; i++) {
                nettoyerEntries(LIGNES[i], data.lignes[LIGNES[i]]);
            }
            localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
        } catch (e) {}
    }


    function extraireDurees(texte) {
        if (!texte) return [];
        var clean = texte.replace(/\s+/g, ' ');
        var resultats = [];
        var vus = {};

        function ajouter(raw, sec) {
            if (!sec || sec <= 0) return;
            var label = raw.trim();
            var cle = label + '|' + sec;
            if (vus[cle]) return;
            vus[cle] = true;
            resultats.push({ raw: label, sec: sec });
        }

        var rxMots = /(\d+)\s*(jours?|heures?|minutes?|secondes?)/gi;
        var m;
        var blocMots = '';
        var secMots = 0;
        while ((m = rxMots.exec(clean)) !== null) {
            var valM = parseInt(m[1], 10);
            var unitM = m[2].toLowerCase();
            blocMots += (blocMots ? ' ' : '') + m[0];
            if (unitM.indexOf('jour') === 0) secMots += valM * 86400;
            else if (unitM.indexOf('heure') === 0) secMots += valM * 3600;
            else if (unitM.indexOf('minute') === 0) secMots += valM * 60;
            else if (unitM.indexOf('seconde') === 0) secMots += valM;
        }
        if (secMots > 0) ajouter(blocMots, secMots);

        // Format court (« 3J 23h 12m 4s ») : les morceaux qui se suivent forment UNE durée, à additionner
        var rxBloc = /\d+\s*[jhms](?![a-zà-ÿ\d])(?:\s+\d+\s*[jhms](?![a-zà-ÿ\d]))*/gi;
        while ((m = rxBloc.exec(clean)) !== null) {
            var secB = 0;
            var rxT = /(\d+)\s*([jhms])/gi;
            var t;
            while ((t = rxT.exec(m[0])) !== null) {
                var valT = parseInt(t[1], 10);
                var unitT = t[2].toLowerCase();
                if (unitT === 'j') secB += valT * 86400;
                else if (unitT === 'h') secB += valT * 3600;
                else if (unitT === 'm') secB += valT * 60;
                else secB += valT;
            }
            ajouter(m[0], secB);
        }

        return resultats;
    }

    function formatCompact(sec) {
        if (!sec || sec <= 0) return '';
        var j = Math.floor(sec / 86400);
        var h = Math.floor((sec % 86400) / 3600);
        var m = Math.floor((sec % 3600) / 60);
        if (j > 0 && h > 0) return j + 'J ' + h + 'h';
        if (j > 0) return j + 'J';
        if (h > 0 && m > 0) return h + 'h ' + m + 'm';
        if (h > 0) return h + 'h';
        if (m > 0) return m + 'm';
        return sec + 's';
    }

    function formatDateHeure(ts) {
        if (!ts || ts <= 0) return '';
        var d = new Date(ts);
        function pad(n) { return n < 10 ? '0' + n : String(n); }
        return pad(d.getDate()) + '/' + pad(d.getMonth() + 1) + ' ' +
               pad(d.getHours()) + ':' + pad(d.getMinutes()) + ':' + pad(d.getSeconds());
    }

    function extraireActifStrict(nomsList, prefixeSpan) {
        var centre = cible.querySelector('#centre') || cible.body;
        if (!centre) return null;

        var candidats = centre.querySelectorAll('strong, p, div, tr');
        for (var i = 0; i < candidats.length; i++) {
            var el = candidats[i];
            if (el.closest('#boiteComptePlus')) continue;
            if (el.querySelector('strong, p, div, tr')) continue;

            var txt = (el.innerText || el.textContent || '').replace(/\s+/g, ' ').trim();
            if (!txt || txt.length > 220) continue;

            var hasAnnuler = /annuler/i.test(txt) || !!el.querySelector('a[href*="annuler"]');
            var hasFin = /se termine dans/i.test(txt);
            if (!hasAnnuler && !hasFin) continue;

            var spanTimer = prefixeSpan ? el.querySelector('span[id^="' + prefixeSpan + '"]') : null;
            var durees = extraireDurees(spanTimer ? spanTimer.textContent : txt);
            if (!durees.length) continue;

            var maxDur = durees[0];
            for (var dIdx = 1; dIdx < durees.length; dIdx++) {
                if (durees[dIdx].sec > maxDur.sec) maxDur = durees[dIdx];
            }
            // Durée exacte lue dans le compte à rebours du jeu : reste(secondes, "batiment_…")
            // (le texte affiché peut être arrondi ou figé)
            if (spanTimer && spanTimer.id) {
                var scriptsJeu = Array.prototype.map.call(cible.scripts || [], function (sc) { return sc.textContent; }).join('\n');
                var exact = new RegExp('reste\\((\\d+),\\s*["\']' + spanTimer.id + '["\']').exec(scriptsJeu);
                if (exact && Number(exact[1]) > 0) maxDur = { raw: maxDur.raw, sec: Number(exact[1]) };
            }

            var libelle = '';
            if (Array.isArray(nomsList)) {
                // Singulier sans accents, et nom le plus long d'abord : « Jeunes Soldates Naines » n'est pas « Soldates ».
var simple = function (t) { return t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/’/g, "'").replace(/s\b/g, ''); };
var txtSimple = simple(txt), longueur = 0;
for (var nIdx = 0; nIdx < nomsList.length; nIdx++) {
var nomSimple = simple(nomsList[nIdx]);
if (nomSimple.length > longueur && txtSimple.indexOf(nomSimple) !== -1) {
libelle = nomsList[nIdx];
longueur = nomSimple.length;
}
}
            }
            if (!libelle) {
                var avantFin = txt.split(/se termine dans/i)[0] || txt;
                libelle = avantFin.replace(/annuler/i, '').replace(/^[\s\-–—]+/, '').trim();
            }

            return {
                libelle: libelle || 'En cours',
                sec: maxDur.sec,
                rawDuree: (spanTimer ? spanTimer.textContent : maxDur.raw).trim()
            };
        }
        return null;
    }

    function extraireAttaquesEnCours(now) {
        var centre = cible.querySelector('#centre') || cible.body;
        if (!centre) return null;

        var spans = centre.querySelectorAll('span[id^="attaque_"]');
        var entries = [];
        var maxSec = 0;

        for (var i = 0; i < spans.length; i++) {
            var span = spans[i];
            if (span.closest('#boiteComptePlus')) continue;

            var durees = extraireDurees(span.textContent || '');
            var sec = 0;
            for (var d = 0; d < durees.length; d++) {
                if (durees[d].sec > sec) sec = durees[d].sec;
            }
            if (sec > maxSec) maxSec = sec;

            var cible = '';
            var prev = span.previousElementSibling;
            while (prev) {
                var lienMembre = prev.matches && prev.matches('a[href*="Membre.php"]')
                    ? prev
                    : (prev.querySelector && prev.querySelector('a[href*="Membre.php"]'));
                if (lienMembre) {
                    cible = (lienMembre.textContent || '').trim();
                    break;
                }
                prev = prev.previousElementSibling;
            }

            if (!cible) {
                var parentTxt = (span.parentNode && span.parentNode.textContent) || '';
                var mCible = parentTxt.match(/attaquer\s+([^\s(]+)/i);
                if (mCible) cible = mCible[1].trim();
            }

            entries.push({
                gauche: cible || ('Attaque #' + (i + 1)),
                droite: sec > 0 ? formatDateHeure(now + sec * 1000) : 'En cours'
            });
        }

        if (!entries.length) return null;

        var nb = entries.length;
        return {
            detailHtml: '<strong>' + nb + '</strong> ' + (nb > 1 ? 'attaques' : 'attaque'),
            tempsText: maxSec > 0 ? formatCompact(maxSec) : '',
            finTs: maxSec > 0 ? now + maxSec * 1000 : 0,
            entries: entries.slice(0, 15)
        };
    }

    function extraireConvoisEnCours(now) {
        var centre = cible.querySelector('#centre') || cible.body;
        if (!centre) return null;

        var blocs = centre.querySelectorAll('strong, p, div, tr');
        var entries = [];
        var maxSec = 0;
        var vus = {};

        for (var i = 0; i < blocs.length; i++) {
            var el = blocs[i];
            if (el.closest('#boiteComptePlus')) continue;
            if (el.querySelector('strong, p, div, tr')) continue;

            var txt = (el.innerText || el.textContent || '').replace(/\s+/g, ' ').trim();
            if (!txt || txt.length > 260) continue;
            if (!/livrer|convoi/i.test(txt)) continue;

            var durees = extraireDurees(txt);
            if (!durees.length) continue;

            var sec = 0;
            for (var d = 0; d < durees.length; d++) {
                if (durees[d].sec > sec) sec = durees[d].sec;
            }
            if (sec > maxSec) maxSec = sec;

            var lienMembre = el.querySelector('a[href*="Membre.php"]');
            var destinataire = lienMembre ? (lienMembre.textContent || '').trim() : '';
            if (!destinataire) {
                var mDest = txt.match(/\ba\s+([^\s]+)\s+dans\b/i);
                if (mDest) destinataire = mDest[1].trim();
            }
            if (!destinataire) destinataire = 'Convoi #' + (entries.length + 1);

            var droite = sec > 0 ? formatDateHeure(now + sec * 1000) : 'En cours';
            var cle = destinataire + '|' + droite;
            if (vus[cle]) continue;
            vus[cle] = true;

            entries.push({
                gauche: destinataire,
                droite: droite
            });
        }

        if (!entries.length) return null;

        var nb = entries.length;
        return {
            detailHtml: '<strong>' + nb + '</strong> ' + (nb > 1 ? 'convois' : 'convoi'),
            tempsText: maxSec > 0 ? formatCompact(maxSec) : '',
            finTs: maxSec > 0 ? now + maxSec * 1000 : 0,
            entries: entries.slice(0, 15)
        };
    }

    function creerPopupDroite() {
        if (popupEl) return popupEl;
        fzInjecterThemeFenetres();
        popupEl = document.createElement('div');
        popupEl.id = 'fz_cp_popup_droite';
        popupEl.className = 'fz-popover';
        popupEl.style.position = 'fixed';
        popupEl.style.display = 'none';
        popupEl.style.zIndex = '2147483646';
        popupEl.style.minWidth = '210px';
        popupEl.style.maxWidth = '320px';
        popupEl.style.overflow = 'auto';
        popupEl.style.padding = '8px 10px';
        popupEl.style.opacity = '1';

        popupEl.addEventListener('mouseenter', function () { clearTimeout(hideTimeout); });
        popupEl.addEventListener('mouseleave', function () { cacherPopup(); });

        document.body.appendChild(popupEl);
        return popupEl;
    }

    function cacherPopup() {
        clearTimeout(hideTimeout);
        hideTimeout = setTimeout(function () {
            if (popupEl) popupEl.style.display = 'none';
        }, 120);
    }

    function afficherPopupPourLigne(trEl, key) {
        clearTimeout(hideTimeout);

        var data = lireCache();
        var info = data.lignes[key] || DEFAUT.lignes[key];
        var pop = creerPopupDroite();

        var titres = {
            ponte: 'PONTES',
            construction: 'CONSTRUCTION',
            recherche: 'RECHERCHE',
            chasse: 'CHASSES',
            attaque: 'ATTAQUES',
            convoi: 'CONVOIS'
        };

        var now = Date.now();
        var resteSec = info.finTs > now ? Math.floor((info.finTs - now) / 1000) : 0;
        var tempsTxt = resteSec > 0 ? formatCompact(resteSec) : (info.tempsText || '');

        var rowsHtml = '';
        if (Array.isArray(info.entries) && info.entries.length > 0) {
            for (var i = 0; i < info.entries.length; i++) {
                var item = info.entries[i];
                rowsHtml += '<tr style="border-bottom:1px solid rgba(136,96,44,0.22);">' +
                    '<td style="padding:3px 10px 3px 0;color:#38240e;font-weight:600;white-space:nowrap;">' + item.gauche + '</td>' +
                    '<td style="padding:3px 0;color:#725d34;text-align:right;white-space:nowrap;">' + item.droite + '</td>' +
                    '</tr>';
            }
        } else {
            rowsHtml = '<tr>' +
                '<td style="padding:3px 10px 3px 0;color:#38240e;">' + (info.detailHtml || '<i>Aucune activité</i>') + '</td>' +
                '<td style="padding:3px 0;color:#725d34;text-align:right;white-space:nowrap;">' + (tempsTxt || '-') + '</td>' +
                '</tr>';
        }

        pop.innerHTML =
            '<div class="fz-popover-titre">' +
            '<span>' + (titres[key] || key.toUpperCase()) + '</span>' +
            '<span>' + (tempsTxt || '') + '</span>' +
            '</div>' +
            '<table style="width:100%;border-collapse:collapse;"><tbody>' + rowsHtml + '</tbody></table>';

        var titreEl = document.querySelector(SELECTEUR_TITRE_CP);
        var boite = titreEl || document.getElementById('boiteComptePlus') || trEl;
        var rectBoite = boite.getBoundingClientRect();
        var rectLigne = trEl.getBoundingClientRect();

        var espaceDroite = window.innerWidth - rectBoite.right - 16;
        pop.style.display = 'block';
        pop.style.maxHeight = (window.innerHeight - 16) + 'px';
        pop.style.maxWidth = (espaceDroite >= 200 ? Math.min(320, espaceDroite) : Math.min(320, window.innerWidth - 16)) + 'px';
        var popRect = pop.getBoundingClientRect();

        var left;
        var top;
        if (espaceDroite >= 200) {
            left = Math.round(rectBoite.right + 8);
            if (left + popRect.width > window.innerWidth - 8) {
                left = Math.max(8, window.innerWidth - popRect.width - 8);
            }
            top = Math.round(rectLigne.top);
            if (key === 'chasse' || key === 'attaque' || key === 'convoi' || top + popRect.height > window.innerHeight - 8) {
                top = Math.max(8, Math.min(Math.round(rectLigne.top), window.innerHeight - popRect.height - 8));
            }
        } else {
            left = Math.max(8, Math.min(Math.round(rectBoite.left), window.innerWidth - popRect.width - 8));
            top = Math.round(rectLigne.bottom + 6);
            if (top + popRect.height > window.innerHeight - 8) {
                top = Math.max(8, Math.round(rectLigne.top - popRect.height - 6));
            }
        }

        pop.style.left = left + 'px';
        pop.style.top = top + 'px';
    }

    function attacherSurvolLignes(table) {
        for (var i = 0; i < LIGNES.length; i++) {
            (function (key) {
                var tr = table.querySelector('#ligne_' + key);
                if (!tr || tr.dataset.fzHoverBound === '1') return;
                tr.dataset.fzHoverBound = '1';

                tr.addEventListener('mouseenter', function () { afficherPopupPourLigne(tr, key); });
                tr.addEventListener('mouseleave', function () { cacherPopup(); });
            })(LIGNES[i]);
        }
    }

    function construireTable() {
        var table = document.createElement('table');
        table.id = 'fz_mini_cp_table';
        table.style.width = '100%';
        table.style.borderCollapse = 'collapse';
        table.style.boxSizing = 'border-box';
        table.style.paddingRight = '8px';
        table.innerHTML =
            '<tbody>' +
            '<tr id="ligne_ponte" onclick="document.location.href=\'Reine.php\'" class="lien tooltip_compte_plus" title="" style="cursor:pointer;">' +
            '<td><a href="Reine.php"><div class="mini_icone_ponte"></div></a></td>' +
            '<td><a href="Reine.php" id="detail_ponte"><i>Aucune ponte</i></a></td>' +
            '<td style="text-align:right;padding-right:6px;"><a href="Reine.php" id="temps_ponte" style="width:58px;display:block;overflow:hidden;white-space:nowrap;"></a></td>' +
            '</tr>' +
            '<tr id="ligne_construction" onclick="document.location.href=\'construction.php\'" class="lien tooltip_compte_plus" title="" style="cursor:pointer;">' +
            '<td><a href="construction.php"><div class="mini_icone_construction"></div></a></td>' +
            '<td><a href="construction.php" id="detail_construction"><i>Aucune construction</i></a></td>' +
            '<td style="text-align:right;padding-right:6px;"><a href="construction.php" id="temps_construction" style="width:58px;display:block;overflow:hidden;white-space:nowrap;"></a></td>' +
            '</tr>' +
            '<tr id="ligne_recherche" onclick="document.location.href=\'laboratoire.php\'" class="lien tooltip_compte_plus" title="" style="cursor:pointer;">' +
            '<td><a href="laboratoire.php"><div class="mini_icone_recherche"></div></a></td>' +
            '<td><a href="laboratoire.php" id="detail_recherche"><i>Aucune recherche</i></a></td>' +
            '<td style="text-align:right;padding-right:6px;"><a href="laboratoire.php" id="temps_recherche" style="width:58px;display:block;overflow:hidden;white-space:nowrap;"></a></td>' +
            '</tr>' +
            '<tr id="ligne_chasse" onclick="document.location.href=\'Ressources.php\'" class="lien tooltip_compte_plus" title="" style="cursor:pointer;">' +
            '<td><a href="Ressources.php"><div class="mini_icone_chasse"></div></a></td>' +
            '<td><a href="Ressources.php" id="detail_chasse"><i>Aucune chasse</i></a></td>' +
            '<td style="text-align:right;padding-right:6px;"><a href="Ressources.php" id="temps_chasse" style="width:58px;display:block;overflow:hidden;white-space:nowrap;"></a></td>' +
            '</tr>' +
            '<tr id="ligne_attaque" onclick="document.location.href=\'Armee.php\'" class="lien tooltip_compte_plus" title="" style="cursor:pointer;">' +
            '<td><a href="Armee.php"><div class="mini_icone_attaque"></div></a></td>' +
            '<td colspan="2"><a href="Armee.php" id="detail_attaque"><i>Aucune attaque</i></a></td>' +
            '<td style="text-align:right;padding-right:6px;display:none;"><a href="Armee.php" id="temps_attaque" style="width:58px;display:block;overflow:hidden;white-space:nowrap;"></a></td>' +
            '</tr>' +
            '<tr id="ligne_convoi" onclick="document.location.href=\'commerce.php\'" class="lien tooltip_compte_plus" title="" style="cursor:pointer;">' +
            '<td><a href="commerce.php"><div class="mini_icone_convoi"></div></a></td>' +
            '<td colspan="2"><a href="commerce.php" id="detail_convoi"><i>Aucun convoi</i></a></td>' +
            '<td style="text-align:right;padding-right:6px;display:none;"><a href="commerce.php" id="temps_convoi" style="width:58px;display:block;overflow:hidden;white-space:nowrap;"></a></td>' +
            '</tr>' +
            '<tr>' +
            '<td colspan="3">' +
            '<form method="post" action="classementAlliance.php">' +
            '<span role="status" aria-live="polite" class="ui-helper-hidden-accessible"></span>' +
            '<input type="text" name="requete" id="requete" placeholder="Rechercher Joueur ou Alliance" style="text-align:center; width:100%; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;" class="ui-autocomplete-input" autocomplete="off">' +
            '</form>' +
            '</td>' +
            '</tr>' +
            '</tbody>';
        return table;
    }

    // Écran tactile : 1er appui = détail (comme le survol), 2e appui = ouvre la page.
    function activerAppui(table) {
        if (!window.matchMedia('(hover: none)').matches) return;
        var ouverte = null;
        table.addEventListener('click', function (e) {
            var tr = e.target.closest('tr[id^="ligne_"]');
            if (!tr || ouverte === tr) return;
            e.preventDefault();
            e.stopPropagation();
            ouverte = tr;
            clearTimeout(hideTimeout);
            afficherPopupPourLigne(tr, tr.id.slice('ligne_'.length));
        }, true);
        // Appui ailleurs : on referme
        document.addEventListener('click', function (e) {
            if (table.contains(e.target) || (popupEl && popupEl.contains(e.target))) return;
            ouverte = null;
            cacherPopup();
        }, true);
    }

    function afficherDansConteneur(conteneur, data) {
// Vrai Compte + actif (le jeu affiche son propre tableau) : le tableau de bord ne s'affiche pas.
var natif = Array.prototype.some.call(conteneur.querySelectorAll('table:not(#fz_mini_cp_table)'), function (t) {
return !!t.querySelector('a[href*="construction.php"]');
});
if (natif) {
var double_ = conteneur.querySelector('#fz_mini_cp_table');
if (double_) double_.remove();
return;
}
        var boite = document.getElementById('boiteComptePlus');
        if (boite && boite.style.display === 'none') {
            boite.style.display = 'block';
        }

        var table = conteneur.querySelector('#fz_mini_cp_table');
        if (!table) {
            var astuceDiv = conteneur.querySelector(':scope > div');
            if (astuceDiv && astuceDiv.style.display !== 'none') {
                astuceDiv.style.display = 'none';
            }
            table = construireTable();
            conteneur.appendChild(table);
            activerAppui(table);
        }

        attacherSurvolLignes(table);

        var now = Date.now();
        for (var i = 0; i < LIGNES.length; i++) {
            var key = LIGNES[i];
            var info = data.lignes[key];
            if (!info) continue;

            var detailEl = table.querySelector('#detail_' + key);
            var tempsEl = table.querySelector('#temps_' + key);
            if (!detailEl || !tempsEl) continue;

            var detailTd = detailEl.closest('td');
            var tempsTd = tempsEl.closest('td');

            if (key === 'chasse' && info.retours) {
                var aVenir = info.retours.filter(function (t) { return t > now; });
                var n = aVenir.length;
                info = {
                    detailHtml: n ? '<strong>' + n + '</strong> ' + (n > 1 ? 'chasses' : 'chasse') : DEFAUT.lignes.chasse.detailHtml,
                    finTs: n ? aVenir[0] : 0,
                    entries: aVenir.map(function (t, k) { return { gauche: 'Chasse #' + (k + 1), droite: formatDateHeure(t) }; })
                };
                data.lignes.chasse = Object.assign(info, { retours: aVenir });
            }
            if (key === 'ponte') {
                // Fin des pontes : relevé commun avec le module Pontes (FZ_PONTE)
                var fin = FZ_PONTE.lire(FZ_PONTE.pseudo(document));
                if (fin > now && !(info.finTs > now)) {
                    info = { detailHtml: 'Pontes en cours', finTs: fin, entries: [{ gauche: 'Fin des pontes', droite: formatDateHeure(fin) }] };
                    data.lignes.ponte = info;
                }
            }
            if (info.finTs && info.finTs <= now) info = clonerDefaut().lignes[key];

            var tempsAffiche = info.tempsText || '';
            if (info.finTs && info.finTs > now) {
                tempsAffiche = formatCompact(Math.floor((info.finTs - now) / 1000));
            }

            var htmlCible = info.detailHtml || DEFAUT.lignes[key].detailHtml;
            if (detailEl.innerHTML !== htmlCible) {
                detailEl.innerHTML = htmlCible;
            }
            if (tempsEl.textContent !== tempsAffiche) {
                tempsEl.textContent = tempsAffiche;
            }

            if (tempsAffiche) {
                if (detailTd && detailTd.hasAttribute('colspan')) detailTd.removeAttribute('colspan');
                if (tempsTd && tempsTd.style.display !== 'table-cell') tempsTd.style.display = 'table-cell';
            } else if (key === 'attaque' || key === 'convoi') {
                if (detailTd && detailTd.getAttribute('colspan') !== '2') detailTd.setAttribute('colspan', '2');
                if (tempsTd && tempsTd.style.display !== 'none') tempsTd.style.display = 'none';
            }
        }
    }

    function capturerPageCourante(data, pageNom) {
        var page = pageNom || location.pathname.split('/').pop().toLowerCase();
        var now = Date.now();

        if (page === 'construction.php') {
            var c = extraireActifStrict([
                'Champignonniere', 'Champignonnière', 'Entrepot de Nourriture', 'Entrepôt de Nourriture',
                'Entrepot de Materiaux', 'Entrepôt de Matériaux', 'Couveuse', 'Solarium',
                'Laboratoire', 'Salle d\'analyse', 'Salle d’analyse', 'Salle de combat',
                'Caserne', 'Dome', 'Dôme', 'Loge Imperiale', 'Loge Impériale'
            ], 'batiment_');
            if (c) {
                var finTsC = c.sec > 0 ? now + c.sec * 1000 : 0;
                data.lignes.construction = {
                    detailHtml: c.libelle,
                    tempsText: formatCompact(c.sec),
                    finTs: finTsC,
                    entries: [{
                        gauche: c.libelle,
                        droite: finTsC > 0 ? formatDateHeure(finTsC) : c.rawDuree
                    }]
                };
            } else {
                data.lignes.construction = clonerDefaut().lignes.construction; // rien en cours (terminée ou annulée)
            }
        }

        if (page === 'reine.php') {
            FZ_PONTE.releverDepuis(cible, FZ_PONTE.pseudo(document), now);
            data.lignes.ponte = clonerDefaut().lignes.ponte;
            var unites = [
                'Tueuse d\'Elite', 'Tueuse d’Élite', 'Tueuses', 'Tueuse',
                'Tank d\'Elite', 'Tank d’Élite', 'Tanks', 'Tank',
                'Soldate d\'Elite', 'Soldate d’Élite', 'Soldates', 'Soldate',
                'Artilleuse d\'Elite', 'Artilleuse d’Élite', 'Artilleuses', 'Artilleuse',
                'Concierge d\'Elite', 'Concierge d’Élite', 'Concierges', 'Concierge',
                'Jeune Soldate Naine', 'Jeune Soldate',
                'Naine d\'Elite', 'Naine d’Élite', 'Soldates Naines', 'Soldate Naine',
                'Ouvrieres', 'Ouvrières', 'Ouvriere', 'Ouvrière'
            ];
            var blocP = extraireActifStrict(unites, null);
            if (blocP) {
                var finTsP = blocP.sec > 0 ? now + blocP.sec * 1000 : 0;
                data.lignes.ponte = {
                    detailHtml: blocP.libelle,
                    tempsText: formatCompact(blocP.sec),
                    finTs: finTsP,
                    entries: [{
                        gauche: blocP.libelle,
                        droite: finTsP > 0 ? formatDateHeure(finTsP) : blocP.rawDuree
                    }]
                };
            }
        }

        if (page === 'laboratoire.php') {
            var recherches = [
                'Technique de ponte', 'Bouclier Thoracique', 'Armes', 'Architecture',
                'Communication avec les animaux', 'Vitesse de chasse',
                'Vitesse d\'attaque', 'Vitesse d’attaque', 'Genetique', 'Génétique',
                'Acide', 'Poison'
            ];
            var blocR = extraireActifStrict(recherches, null);
            if (blocR) {
                var finTsR = blocR.sec > 0 ? now + blocR.sec * 1000 : 0;
                data.lignes.recherche = {
                    detailHtml: blocR.libelle,
                    tempsText: formatCompact(blocR.sec),
                    finTs: finTsR,
                    entries: [{
                        gauche: blocR.libelle,
                        droite: finTsR > 0 ? formatDateHeure(finTsR) : blocR.rawDuree
                    }]
                };
            } else {
                data.lignes.recherche = clonerDefaut().lignes.recherche; // rien en cours (terminée ou annulée)
            }
        }

        if (page === 'ressources.php') {
            // Retours lus dans les comptes à rebours du jeu : reste(secondes, "chasse_…")
            var scripts = Array.prototype.map.call(cible.scripts, function (sc) { return sc.textContent; }).join('\n');
            var retours = [];
            cible.querySelectorAll('span[id^="chasse_"]').forEach(function (span) {
                var r = new RegExp('reste\\((\\d+),\\s*["\']' + span.id + '["\']').exec(scripts);
                if (r) retours.push(now + Number(r[1]) * 1000);
            });
            retours.sort(function (x, y) { return x - y; });
            data.lignes.chasse = Object.assign(clonerDefaut().lignes.chasse, { retours: retours });
        }

        if (page === 'armee.php') {
            var att = extraireAttaquesEnCours(now);
            data.lignes.attaque = att || clonerDefaut().lignes.attaque;
        }

        if (page === 'commerce.php') {
            var conv = extraireConvoisEnCours(now);
            data.lignes.convoi = conv || clonerDefaut().lignes.convoi;
        }

        data.ts = now;
        sauverCache(data);
    }

    function tickAffichage() {
        var conteneur = document.querySelector(SELECTEUR_CONTENU);
        if (!conteneur) return;
        var data = lireCache();
        afficherDansConteneur(conteneur, data);
        sauverCache(data);
    }

    // Les infos du tableau viennent de pages du jeu (Reine, Construction, Laboratoire…). On les relit
    // en arrière-plan pour qu'elles restent à jour sans avoir à visiter chaque page.
    var PAGES_SOURCES = [
        { page: 'reine.php', url: 'Reine.php' },
        { page: 'construction.php', url: 'construction.php' },
        { page: 'laboratoire.php', url: 'laboratoire.php' },
        { page: 'ressources.php', url: 'Ressources.php' },
        { page: 'armee.php', url: 'Armee.php' },
        { page: 'commerce.php', url: 'commerce.php' }
    ];
    var CLE_MAJ = 'fz_cp_maj_v1';
    var AGE_MAX_MS = 2 * 60 * 1000;
    var majEnCours = false;

    function majArriere() {
        if (majEnCours) return;
        var dernier = Number(localStorage.getItem(CLE_MAJ)) || 0;
        if (Date.now() - dernier < AGE_MAX_MS) return; // déjà fait récemment (aussi par un autre onglet)
        try { localStorage.setItem(CLE_MAJ, String(Date.now())); } catch (e) {}
        majEnCours = true;
        var pageCourante = location.pathname.split('/').pop().toLowerCase();
        var i = 0;
        (function suivante() {
            if (i >= PAGES_SOURCES.length) { majEnCours = false; return; }
            var src = PAGES_SOURCES[i++];
            if (src.page === pageCourante) { suivante(); return; }
            fetch('/' + src.url, { credentials: 'same-origin', cache: 'no-store' })   // jamais une copie en cache : sinon le temps restant serait périmé
                .then(function (r) { if (!r.ok) throw new Error('statut ' + r.status); return r.text(); })
                .then(function (html) {
                    var doc = new DOMParser().parseFromString(html, 'text/html');
                    if (!doc.querySelector('#pseudo')) return; // page de connexion : on ne touche à rien
                    var data = lireCache();
                    cible = doc;
                    try { capturerPageCourante(data, src.page); } finally { cible = document; }
                    tickAffichage();
                })
                .catch(function () {})
                .then(function () { setTimeout(suivante, 300); });
        })();
    }

    function demarrer() {
        var data = lireCache();
        capturerPageCourante(data);
        tickAffichage();
        setTimeout(majArriere, 1500);
        setInterval(majArriere, 60000);
        document.addEventListener('visibilitychange', function () { if (!document.hidden) majArriere(); });

        var retry = setInterval(function () {
            if (document.querySelector('#fz_mini_cp_table')) {
                clearInterval(retry);
                return;
            }
            tickAffichage();
        }, 400);

        setInterval(tickAffichage, 1000);
        setTimeout(function () { clearInterval(retry); }, 15000);
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', demarrer);
    } else {
        demarrer();
    }
}); // fin MODULE TABLEAU-BORD

/* Code partagé : conseil Armes / Bouclier (Prévisions) et outils de la page Reine (Fin de ponte). */
function outilsLaboReine(partie) {
  // Le script d'origine utilisait GM_* : même rôle avec le stockage du navigateur.
  const GM_getValue = (k, d) => { const v = localStorage.getItem(k); return v === null ? d : v; };
  const GM_setValue = (k, v) => localStorage.setItem(k, v);
  "use strict";

  const SERVEUR = location.host;
  const CLE_CACHE = `fz_conseil_labo_${SERVEUR}`;
  const DUREE_CACHE_MS = 10 * 60 * 1000;
  const DEBUG_PREFIX = "[FZ-Conseil-Labo]";
  // Optionnel : temps réel par ouvrière en secondes (ex. 2458800 / 21474836480 pour 28 j 11 h). Laisser null pour lire Reine.php.
  const TEMPS_OUVRIERE_SEC_OVERRIDE = null;

  const UNITES_REFERENCE = {
    bouclier: "jeune soldate naine",
    armeAttaque: "tank",
    armeDefense: "tueuse d'elite",
  };


  const STATS_UNITES = {
    "ouvriere": { nom: "Ouvrière", pluriel: "Ouvrières", pv: 0, vie: 0, atk: 0, def: 0, nourriture: 5 },
    "jeune soldate naine": { nom: "Jeune Soldate Naine", pluriel: "Jeunes Soldates Naines", pv: 8, vie: 8, atk: 3, def: 2, nourriture: 16 },
    "soldate naine": { nom: "Soldate Naine", pluriel: "Soldates Naines", pv: 10, vie: 10, atk: 5, def: 4, nourriture: 20 },
    "naine d'elite": { nom: "Naine d’Elite", pluriel: "Naines d’Elite", pv: 13, vie: 13, atk: 7, def: 6, nourriture: 26 },
    "jeune soldate": { nom: "Jeune Soldate", pluriel: "Jeunes Soldates", pv: 16, vie: 16, atk: 10, def: 9, nourriture: 30 },
    "soldate": { nom: "Soldate", pluriel: "Soldates", pv: 20, vie: 20, atk: 15, def: 14, nourriture: 36 },
    "soldate d'elite": { nom: "Soldate d’élite", pluriel: "Soldates d’élite", pv: 27, vie: 27, atk: 24, def: 23, nourriture: 44 },
    "concierge": { nom: "Concierge", pluriel: "Concierges", pv: 30, vie: 30, atk: 1, def: 25, nourriture: 70 },
    "artilleuse": { nom: "Artilleuse", pluriel: "Artilleuses", pv: 10, vie: 10, atk: 30, def: 15, nourriture: 30 },
    "artilleuse d'elite": { nom: "Artilleuse d’élite", pluriel: "Artilleuses d’élite", pv: 12, vie: 12, atk: 35, def: 18, nourriture: 34 },
    "tank": { nom: "Tank", pluriel: "Tanks", pv: 35, vie: 35, atk: 55, def: 1, nourriture: 100 },
    "tueuse": { nom: "Tueuse", pluriel: "Tueuses", pv: 50, vie: 50, atk: 50, def: 50, nourriture: 80 },
    "tueuse d'elite": { nom: "Tueuse d’élite", pluriel: "Tueuses d’élite", pv: 55, vie: 55, atk: 55, def: 55, nourriture: 90 },
  };

  function log(...args) {
    try {
      console.log(DEBUG_PREFIX, ...args);
    } catch (e) {}
  }

  function warn(...args) {
    try {
      console.warn(DEBUG_PREFIX, ...args);
    } catch (e) {}
  }

  function normaliser(txt) {
    return (txt || "")
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[’']/g, "'")
      .replace(/\s+/g, " ")
      .trim();
  }

  function extraireNombre(txt) {
    if (!txt) return 0;
    const m = String(txt).match(/\d[\d\s\u00a0\u202f.,]*/);
    if (!m) return 0;
    const clean = m[0].replace(/[^\d]/g, "");
    if (!clean) return 0;
    const val = Number(clean);
    return Number.isFinite(val) ? val : 0;
  }

  function parserDureeSecondes(txt) {
    if (!txt) return 0;
    const sTxt = String(txt).replace(/,/g, ".");
    let total = 0;

    const j = sTxt.match(/(\d+(?:\.\d+)?(?:e[+-]?\d+)?)\s*j(?:ours?)?/i);
    const h = sTxt.match(/(\d+(?:\.\d+)?(?:e[+-]?\d+)?)\s*h(?:eures?)?/i);
    const m = sTxt.match(/(\d+(?:\.\d+)?(?:e[+-]?\d+)?)\s*m(?:in(?:utes?)?)?(?![a-z])/i);
    const s = sTxt.match(/(\d+(?:\.\d+)?(?:e[+-]?\d+)?)\s*s(?:ec(?:ondes?)?)?(?![a-z])/i);

    if (j) total += parseFloat(j[1]) * 86400;
    if (h) total += parseFloat(h[1]) * 3600;
    if (m) total += parseFloat(m[1]) * 60;
    if (s) total += parseFloat(s[1]);

    if (total > 0) return total;

    const hms = sTxt.match(/\b(\d{1,3}):(\d{2})(?::(\d{2}))?\b/);
    if (hms) {
      if (hms[3] !== undefined) {
        return (
          parseInt(hms[1], 10) * 3600 +
          parseInt(hms[2], 10) * 60 +
          parseInt(hms[3], 10)
        );
      }
      return parseInt(hms[1], 10) * 60 + parseInt(hms[2], 10);
    }

    return 0;
  }

  function fmt(n) {
    const val = Number.isFinite(n) ? Math.round(n) : 0;
    return val
      .toLocaleString("fr-FR")
      .replace(/\u202f|\s/g, "\u00a0");
  }

  function formaterDuree(sec) {
    if (!sec || sec <= 0) return "0\u00a0s";
    const totalSec = Math.round(sec);
    const jours = Math.floor(totalSec / 86400);
    const heures = Math.floor((totalSec % 86400) / 3600);
    if (jours > 0) {
      return `${jours}\u00a0j ${heures}\u00a0h`;
    }
    const minutes = Math.floor((totalSec % 3600) / 60);
    const secondes = totalSec % 60;
    if (heures > 0) {
      return `${heures}\u00a0h ${minutes}\u00a0min`;
    }
    return `${minutes}\u00a0min ${secondes}\u00a0s`;
  }

  function chargerCache() {
    try {
      const brut = GM_getValue(CLE_CACHE, "");
      return brut ? JSON.parse(brut) : {};
    } catch (e) {
      return {};
    }
  }

  function sauverCache(data) {
    try {
      GM_setValue(CLE_CACHE, JSON.stringify(data));
    } catch (e) {}
  }

  function extraireNiveauDansConteneur(conteneur, motsCles = []) {
    if (!conteneur) return null;
    const zones = [conteneur];
    if (conteneur.parentElement && conteneur.parentElement.children && conteneur.parentElement.children.length <= 6) {
      zones.push(conteneur.parentElement);
    }

    for (const z of zones) {
      const nivSpan = z.querySelector(".niveau_amelioration, [class*='niveau']");
      const textes = [];
      if (nivSpan && nivSpan.textContent) textes.push(nivSpan.textContent);
      if (z.textContent) textes.push(z.textContent);

      for (const raw of textes) {
        const norm = normaliser(raw);
        // Évite d'attraper le niveau cible d'une action ("construire le niveau 42" / "ameliorer au niveau 42")
        // si une mention explicite "niveau 41" ou "actuel" est présente, ou ne garde que la première occurrence hors verbe d'action
        const matchesNiveau = [...norm.matchAll(/\b(?:niveau|niv\.?)\s*(?:actuel\s*)?:?\s*(\d+)/gi)];
        for (const m of matchesNiveau) {
          const pos = m.index || 0;
          const prefixe = norm.slice(Math.max(0, pos - 25), pos);
          if (!/(?:construire|ameliorer|passer|prochain|suivant|futur|cible|cout)\b/.test(prefixe)) {
            return parseInt(m[1], 10);
          }
        }
        if (matchesNiveau.length > 0) {
          return parseInt(matchesNiveau[0][1], 10);
        }

        for (const mc of motsCles) {
          const mcNorm = normaliser(mc);
          if (!mcNorm) continue;
          const esc = mcNorm.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
          const reAfter = new RegExp(`\b${esc}\s*(?:niveau|niv\.?)?\s*:?\s*(\d+)\b`, "i");
          const mAfter = norm.match(reAfter);
          if (mAfter) return parseInt(mAfter[1], 10);
        }
      }
    }
    return null;
  }

  function extraireNiveauAmeliorationDepuisDoc(doc, motsCles) {
    if (!doc || !Array.isArray(motsCles) || !motsCles.length) return null;
    const clesNorm = motsCles.map((mc) => normaliser(mc));

    // 1. Recherche dans les lignes / blocs contenant un titre ou libellé correspondant
    const candidats = [...doc.querySelectorAll("tr.ligneAmelioration, tr, .ligneAmelioration, .amelioration, div, li, p")];
    for (const el of candidats) {
      if (el.children && el.children.length > 18) continue;
      const h2 = el.querySelector("h2, h3, h4, strong, b, a");
      const texteTitre = h2 ? h2.textContent : "";
      const titreNorm = normaliser(texteTitre);
      const texteCompletNorm = normaliser(el.textContent || "");

      const matchTitre = titreNorm && clesNorm.some((mc) => titreNorm.includes(mc));
      const matchDirect =
        !matchTitre &&
        el.children.length <= 6 &&
        clesNorm.some((mc) => texteCompletNorm.includes(mc));

      if (!matchTitre && !matchDirect) continue;

      const conteneur =
        el.closest("tr.ligneAmelioration, tr, .ligneAmelioration, .amelioration") || el;
      const niv = extraireNiveauDansConteneur(conteneur, motsCles);
      if (typeof niv === "number" && niv >= 0) return niv;
    }

    return null;
  }

  function extraireNiveauxPonteDepuisDoc(doc) {
    return {
      tdp: extraireNiveauAmeliorationDepuisDoc(doc, ["technique de ponte"]),
      couveuse: extraireNiveauAmeliorationDepuisDoc(doc, ["couveuse"]),
      solarium: extraireNiveauAmeliorationDepuisDoc(doc, ["solarium"]),
    };
  }

  function extraireNiveauTechniquePonteDepuisDoc(doc) {
    return extraireNiveauAmeliorationDepuisDoc(doc, ["technique de ponte"]);
  }

  function detecterNiveauTechniquePonte() {
    return extraireNiveauTechniquePonteDepuisDoc(document);
  }

  function trouverCleUniteDansTexte(texteNorm) {
    const cles = Object.keys(STATS_UNITES).sort((a, b) => b.length - a.length);
    for (const cle of cles) {
      if (texteNorm.includes(cle)) return cle;
    }
    return null;
  }

  function parserPageArmee(doc) {
    const armee = {};
    doc.querySelectorAll("tr").forEach((tr) => {
      const texteLigne = normaliser(tr.textContent);
      const cle = trouverCleUniteDansTexte(texteLigne);
      if (!cle) return;

      const cellules = [...tr.querySelectorAll("td, th")];
      if (!cellules.length) return;

      const nums = cellules
        .map((c) => extraireNombre(c.textContent))
        .filter((n) => n > 0);

      if (nums.length > 0) {
        const val = Math.max(...nums);
        armee[cle] = Math.max(armee[cle] || 0, val);
      }
    });
    return armee;
  }

  function extraireNiveauTableauReine(doc) {
    if (!doc) return null;
    for (const tr of doc.querySelectorAll("table tr, tr")) {
      const txtNorm = normaliser(tr.textContent);
      if (!txtNorm) continue;
      if (txtNorm.includes("technique de ponte")) {
        const m = txtNorm.match(/(?:technique de ponte[^\d]{0,25}(?:niveau|niv\.?)?|niveau|niv\.?)\s*(?::|de|du|d')?\s*(\d+)/i);
        if (m) {
          const val = parseInt(m[1], 10);
          if (Number.isFinite(val) && val >= 0) return val;
        }
        const cellules = [...tr.querySelectorAll("th, td")];
        for (let i = 0; i < cellules.length; i++) {
          const cNorm = normaliser(cellules[i].textContent);
          if (cNorm.includes("technique de ponte") || cNorm.includes("niveau") || cNorm === "niv") {
            const mNum = (cellules[i].textContent || "").match(/(?:niveau|niv\.?)\s*:?\s*(\d+)/i);
            if (mNum) return parseInt(mNum[1], 10);
            if (cellules[i + 1]) {
              const nSuiv = extraireNombre(cellules[i + 1].textContent);
              if (nSuiv > 0 || /^\s*0\s*$/.test(cellules[i + 1].textContent || "")) {
                return nSuiv;
              }
            }
          }
        }
      }
    }
    return null;
  }

  function parserPageReine(doc) {
    let tempsOuvriereSec = 0;
    const unitesReine = {};
    const niveauTableau = extraireNiveauTableauReine(doc);

    doc.querySelectorAll("tr").forEach((tr) => {
      const texteLigne = normaliser(tr.textContent);
      const duree = parserDureeSecondes(tr.textContent);
      if (!duree) return;

      if (
        /^ouvrieres?\b/.test(texteLigne) ||
        (texteLigne.includes("ouvriere") && !texteLigne.includes("ponte") && !tempsOuvriereSec)
      ) {
        if (!tempsOuvriereSec || duree < tempsOuvriereSec) {
          tempsOuvriereSec = duree;
        }
      }

      const cle = trouverCleUniteDansTexte(texteLigne);
      if (cle && !texteLigne.includes("ouvrier")) {
        unitesReine[cle] = {
          cle,
          nom: STATS_UNITES[cle].nom,
          pluriel: STATS_UNITES[cle].pluriel,
          tempsPonteUniteSec: duree,
        };
      }
    });

    if (!tempsOuvriereSec) {
      for (const tr of doc.querySelectorAll("tr")) {
        const texteLigne = normaliser(tr.textContent);
        if (texteLigne.includes("ouvrier") && !trouverCleUniteDansTexte(texteLigne)) {
          const d = parserDureeSecondes(tr.textContent);
          if (d > 0 && (!tempsOuvriereSec || d < tempsOuvriereSec)) {
            tempsOuvriereSec = d;
          }
        }
      }
    }

    // Recherche complémentaire en haut de la page / zone Reine (hors unités de combat)
    if (!tempsOuvriereSec) {
      const zoneHaut = doc.querySelector("#centre") || doc.body;
      if (zoneHaut) {
        const candidatsHaut = [...zoneHaut.querySelectorAll("p, div, span, td, li, h1, h2, h3, h4")];
        for (const el of candidatsHaut) {
          if (el.children && el.children.length > 4) continue;
          const txtNorm = normaliser(el.textContent);
          if (!txtNorm || trouverCleUniteDansTexte(txtNorm)) continue;
          if (txtNorm.includes("ouvrier") || txtNorm.includes("ponte")) {
            const d = parserDureeSecondes(el.textContent);
            if (d > 0 && (!tempsOuvriereSec || d < tempsOuvriereSec)) {
              tempsOuvriereSec = d;
            }
          }
        }
      }
    }

    log("Reine parsée :", { tempsOuvriereSec, niveauTableau, unitesReine });
    return { tempsOuvriereSec, niveauTableau, unitesReine };
  }

  async function recupererDonneesJeu(forcer = false) {
    const cache = chargerCache();
    const maintenant = Date.now();

    if (
      !forcer &&
      cache.timestamp &&
      maintenant - cache.timestamp < DUREE_CACHE_MS &&
      cache.armee &&
      cache.reine &&
      cache.reine.tempsOuvriereSec > 0
    ) {
      return cache;
    }

    const parser = new DOMParser();
    const [resArmee, resReine, resLabo, resConstr] = await Promise.all([
      fetch("/Armee.php", { credentials: "same-origin" }),
      fetch("/Reine.php", { credentials: "same-origin" }),
      fetch("/laboratoire.php", { credentials: "same-origin" }),
      fetch("/construction.php", { credentials: "same-origin" }),
    ]);

    const [htmlArmee, htmlReine, htmlLabo, htmlConstr] = await Promise.all([
      resArmee && resArmee.ok ? resArmee.text() : Promise.resolve(""),
      resReine && resReine.ok ? resReine.text() : Promise.resolve(""),
      resLabo && resLabo.ok ? resLabo.text() : Promise.resolve(""),
      resConstr && resConstr.ok ? resConstr.text() : Promise.resolve(""),
    ]);

    const docArmee = parser.parseFromString(htmlArmee, "text/html");
    const docReine = parser.parseFromString(htmlReine, "text/html");
    const docLabo = parser.parseFromString(htmlLabo, "text/html");
    const docConstr = parser.parseFromString(htmlConstr, "text/html");

    const armee = parserPageArmee(docArmee);
    const reine = parserPageReine(docReine);
    const nivsLabo = extraireNiveauxPonteDepuisDoc(docLabo);
    const nivsConstr = extraireNiveauxPonteDepuisDoc(docConstr);
    const nivLabo = nivsLabo.tdp;
    const tdpNiveau =
      typeof reine.niveauTableau === "number" && reine.niveauTableau >= 0
        ? reine.niveauTableau
        : typeof nivLabo === "number" && nivLabo >= 0
        ? nivLabo
        : cache.tdpNiveau;
    const couveuseNiveau =
      typeof nivsConstr.couveuse === "number" && nivsConstr.couveuse >= 0
        ? nivsConstr.couveuse
        : typeof nivsLabo.couveuse === "number" && nivsLabo.couveuse >= 0
        ? nivsLabo.couveuse
        : cache.couveuseNiveau;
    const solariumNiveau =
      typeof nivsConstr.solarium === "number" && nivsConstr.solarium >= 0
        ? nivsConstr.solarium
        : typeof nivsLabo.solarium === "number" && nivsLabo.solarium >= 0
        ? nivsLabo.solarium
        : cache.solariumNiveau;

    const maj = {
      timestamp: maintenant,
      armee,
      reine,
      tdpNiveau,
      couveuseNiveau,
      solariumNiveau,
    };
    sauverCache(maj);
    return maj;
  }

  function injecterStyles() {
    let style = document.getElementById("fz_conseil_labo_style");
    if (!style) {
      style = document.createElement("style");
      style.id = "fz_conseil_labo_style";
      (document.head || document.documentElement).appendChild(style);
    }
    style.textContent = `
      .fz_conseilCadre {
        margin: 2px 0;
        border: 1px solid rgb(166, 144, 86);
        border-radius: 8px;
        background: rgb(215, 195, 132);
        color: rgb(0, 0, 0);
        font-family: Verdana,Tahoma,sans-serif;
        font-size: 14.4px;
        line-height: 1.22;
        overflow: hidden;
      }
      .fz_conseilBandeau {
        padding: 2px 6px;
        font-size: 14.4px;
        font-weight: bold;
        cursor: pointer;
        user-select: none;
        background: rgb(198, 176, 112);
        color: rgb(0, 0, 0);
      }
      .fz_conseilBandeau:hover {
        background: rgb(186, 163, 98);
      }
      .fz_conseilCadre[data-verdict="ponte"] .fz_conseilBandeau,
      .fz_conseilCadre[data-verdict="neutre"] .fz_conseilBandeau {
        border-left: 3px solid rgb(185, 52, 38);
      }
      .fz_conseilCadre[data-verdict="recherche"] .fz_conseilBandeau {
        border-left: 3px solid rgb(43, 118, 72);
      }
      .fz_conseilCorps {
        padding: 4px 6px;
        background: rgb(215, 195, 132);
        font-size: 14.4px;
        color: rgb(0, 0, 0);
      }
      .fz_conseilCorps p {
        margin: 2px 0;
      }
      .fz_conseilBarres {
        display: flex;
        flex-direction: column;
        gap: 5px;
        margin-bottom: 6px;
      }
      .fz_conseilBarreTete {
        display: flex;
        justify-content: space-between;
        gap: 6px;
        margin-bottom: 2px;
        font-size: 14.4px;
        font-weight: bold;
        color: rgb(0, 0, 0);
      }
      .fz_conseilPiste {
        height: 5px;
        background: rgb(182, 160, 98);
        border-radius: 8px;
        overflow: hidden;
      }
      .fz_conseilPiste > span {
        display: block;
        height: 100%;
        background: rgb(47, 122, 158);
      }
      .fz_conseilBarre.fz_recherche .fz_conseilPiste > span {
        background: rgb(208, 118, 32);
      }
      .fz_conseilDefile {
        overflow-x: auto;
        margin-top: 4px;
      }
      .fz_conseilTableau {
        width: 100%;
        border-collapse: collapse;
        font-size: 14.4px;
        color: rgb(0, 0, 0);
      }
      .fz_conseilTableau th, .fz_conseilTableau td {
        padding: 3px 4px;
        border-bottom: 1px solid rgb(178, 156, 98);
        text-align: right;
      }
      .fz_conseilTableau th:first-child, .fz_conseilTableau td:first-child {
        text-align: left;
      }
      .fz_conseilMeilleure {
        background: rgba(43, 118, 72, 0.16);
        font-weight: bold;
      }
      .fz_conseilNote {
        margin-top: 5px;
        font-size: 14.4px;
        color: rgb(42, 33, 20);
      }
      .fz_conseilMaj {
        margin-left: 6px;
        font-size: 14.4px;
        font-weight: normal;
        text-decoration: underline;
        cursor: pointer;
        color: rgb(0, 0, 0);
      }
      .fz_conseilChoix {
        display: flex;
        align-items: center;
        gap: 5px;
        margin: 0 0 7px 0;
        flex-wrap: wrap;
        font-size: 14.4px;
      }
      .fz_conseilBtnStat {
        padding: 2px 6px;
        border:1px solid #8a784a;
        border-radius: 8px;
        background: rgb(229, 212, 156);
        color: rgb(28, 19, 10);
        font-family: inherit;
        font-size: 14.4px;
        font-weight: bold;
        line-height: 1.15;
        cursor: pointer;
        transition: background-color 0.12s ease, border-color 0.12s ease;
      }
      .fz_conseilBtnStat:hover {
        background: rgb(206, 185, 124);
        border-color: rgb(132, 112, 62);
      }
      .fz_conseilBtnStat[aria-pressed="true"] {
        background: rgb(46, 115, 78);
        color: rgb(255, 255, 255);
        border-color: rgb(33, 86, 58);
        box-shadow: none;
      }
      .fz_conseilUnites summary {
        cursor: pointer;
        font-size: 14.4px;
        font-weight: bold;
        color: rgb(0, 0, 0);
      }
    `;
  }

  function calculerPourUniteRef(cfg, cleRef, contexteLabel, modeStatArme = "attaque") {
    const {
      rechercheType,
      labelStat,
      labelStatSingulier,
      niveauActuel,
      niveauCible,
      coutOuvrieres,
      armee,
      reine,
      niveauPonteTotal,
    } = cfg;

    const champStat =
      rechercheType === "arme"
        ? modeStatArme === "defense"
          ? "def"
          : "atk"
        : "vie";
    const multActuel = 1 + 0.1 * niveauActuel;
    const multSuivant = 1 + 0.1 * niveauCible;

    let statArmeeBase = 0;
    for (const [cle, qte] of Object.entries(armee || {})) {
      const info = STATS_UNITES[cle];
      if (info && qte > 0) {
        const valUnit =
          champStat === "def"
            ? info.def !== undefined
              ? info.def
              : info.defense || 0
            : champStat === "atk"
            ? info.atk !== undefined
              ? info.atk
              : info.attaque || 0
            : info.pv !== undefined
            ? info.pv
            : info.vie || 0;
        statArmeeBase += qte * valUnit;
      }
    }
    const gainRecherche = statArmeeBase * (multSuivant - multActuel);

    const tempsBaseOuvriere = 60;
    const tempsBaseUnites = {
      "jeune soldate naine": 300,
      "soldate naine": 450,
      "naine d'elite": 570,
      "jeune soldate": 740,
      soldate: 1000,
      concierge: 1410,
      artilleuse: 1440,
      "artilleuse d'elite": 1520,
      "soldate d'elite": 1450,
      tank: 1860,
      tueuse: 2740,
      "tueuse d'elite": 2740,
    };

    const refInfoReine = reine && reine.unitesReine ? reine.unitesReine[cleRef] : null;
    const ratioRef = tempsBaseUnites[cleRef] ? tempsBaseUnites[cleRef] / tempsBaseOuvriere : 5;

    const aOverride = typeof TEMPS_OUVRIERE_SEC_OVERRIDE === "number" && TEMPS_OUVRIERE_SEC_OVERRIDE > 0;
    const aNiveauPonte = typeof niveauPonteTotal === "number" && Number.isFinite(niveauPonteTotal) && niveauPonteTotal >= 0;
    const facteurFormule = aNiveauPonte ? Math.pow(0.9, niveauPonteTotal) : 1;

    const tempsOuvriereEffectif = aOverride
      ? TEMPS_OUVRIERE_SEC_OVERRIDE
      : aNiveauPonte
      ? tempsBaseOuvriere * facteurFormule
      : reine && reine.tempsOuvriereSec > 0
      ? reine.tempsOuvriereSec
      : refInfoReine && refInfoReine.tempsPonteUniteSec > 0 && ratioRef > 0
      ? refInfoReine.tempsPonteUniteSec / ratioRef
      : 1;

    const dureePonteSec = coutOuvrieres * tempsOuvriereEffectif;
    const nourritureOuvrieres = coutOuvrieres * 5;

    const sourceTempsLabel = aOverride
      ? "temps ouvrière manuel"
      : aNiveauPonte
      ? `formule 0,9^${niveauPonteTotal}`
      : "lecture Reine.php";

    const toutesUnites = Object.keys(STATS_UNITES).map((cle) => {
      const base = STATS_UNITES[cle];
      const baseUniteSec = cle === "ouvriere" ? tempsBaseOuvriere : (tempsBaseUnites[cle] || 0);
      const ratioUnite = baseUniteSec > 0 ? baseUniteSec / tempsBaseOuvriere : 0;

      const tempsPonteCalcule = aOverride
        ? tempsOuvriereEffectif * ratioUnite
        : aNiveauPonte && baseUniteSec > 0
        ? baseUniteSec * facteurFormule
        : tempsOuvriereEffectif > 0 && ratioUnite > 0
        ? tempsOuvriereEffectif * ratioUnite
        : 0;

      const infoReine = reine && reine.unitesReine ? reine.unitesReine[cle] : null;
      const tempsPonteReine = infoReine && infoReine.tempsPonteUniteSec > 0 ? infoReine.tempsPonteUniteSec : 0;

      const tempsPonteFinal = tempsPonteCalcule > 0 ? tempsPonteCalcule : tempsPonteReine;

      const qte =
        tempsPonteFinal > 0 && dureePonteSec > 0 ? Math.floor(dureePonteSec / tempsPonteFinal) : 0;
      const valBaseStat =
        champStat === "def"
          ? base.def !== undefined
            ? base.def
            : base.defense || 0
          : champStat === "atk"
          ? base.atk !== undefined
            ? base.atk
            : base.attaque || 0
          : base.pv !== undefined
          ? base.pv
          : base.vie || 0;
      const gainUnitaire = valBaseStat * multActuel;
      const gainTotal = qte * gainUnitaire;
      const ecartPct =
        gainTotal > 0 ? Math.round(((gainRecherche - gainTotal) / gainTotal) * 100) : 0;
      return {
        cle,
        nom: base.nom,
        pluriel: base.pluriel,
        qte,
        gainTotal,
        ecartTexte: `${ecartPct >= 0 ? "+" : "−"}${Math.abs(ecartPct)}\u00a0%`,
      };
    });

    const refBase = STATS_UNITES[cleRef] || STATS_UNITES["jeune soldate naine"];
    const refLigne = toutesUnites.find((u) => u.cle === cleRef) || {
      cle: cleRef,
      nom: refBase.nom,
      pluriel: refBase.pluriel,
      qte: 0,
      gainTotal: 0,
      ecartTexte: "0\u00a0%",
    };

    const seuilArmeeBase = refLigne.gainTotal / 0.1;
    const rechercheGagne = statArmeeBase >= seuilArmeeBase && gainRecherche > 0;
    const verdict = rechercheGagne ? "recherche" : "ponte";

    const facteur = rechercheGagne
      ? refLigne.gainTotal > 0
        ? gainRecherche / refLigne.gainTotal
        : 1
      : gainRecherche > 0
      ? refLigne.gainTotal / gainRecherche
      : 1;

    const suffixeCtx = contexteLabel ? ` (${contexteLabel})` : "";
    const resumeTitre = rechercheGagne
      ? `Conseil${suffixeCtx} · Recherche préférable · ${facteur.toFixed(1).replace(".", ",")}\u00a0× plus de ${labelStatSingulier}`
      : `Conseil${suffixeCtx} · Ponte préférable · ${refLigne.pluriel} : ${Math.max(1, Math.round(facteur))}\u00a0×`;

    const maxBarre = Math.max(gainRecherche, refLigne.gainTotal, 1);
    const pctRecherche = Math.min(100, (gainRecherche / maxBarre) * 100);
    const pctPonte = Math.min(100, (refLigne.gainTotal / maxBarre) * 100);

    const lignesTriees = toutesUnites
      .filter((u) => u.qte > 0 || u.cle === cleRef)
      .sort((a, b) => b.gainTotal - a.gainTotal);

    const rowsHtml = lignesTriees
      .map(
        (u, idx) =>
          `<tr${u.cle === cleRef || idx === 0 ? ' class="fz_conseilMeilleure"' : ""}><td>${u.nom}</td><td>${fmt(u.qte)}</td><td>+${fmt(u.gainTotal)}</td><td>${u.ecartTexte}</td></tr>`
      )
      .join("");

    const partieArmeeActuelle =
      statArmeeBase < seuilArmeeBase
        ? `la tienne n'en a que ${fmt(statArmeeBase)}.`
        : `la tienne en a ${fmt(statArmeeBase)}.`;

    return {
      verdict,
      resumeTitre,
      gainRecherche,
      refLigne,
      pctRecherche,
      pctPonte,
      dureePonteSec,
      nourritureOuvrieres,
      seuilArmeeBase,
      partieArmeeActuelle,
      rowsHtml,
      sourceTempsLabel,
    };
  }

  function construireBlocConseilArmeBouclier(cfg) {
    const details = document.createElement("details");
    details.className = "fz_conseilCadre";
    details.setAttribute("data-recherche", cfg.rechercheType);
    details.open = false;

    let modeStatArme = cfg.modeStatArme || "attaque";
    let actualisationEnCours = false;

    function rendre() {
      const estArme = cfg.rechercheType === "arme";
      const estDefense = estArme && modeStatArme === "defense";

      const cleRef = estArme
        ? estDefense
          ? UNITES_REFERENCE.armeDefense
          : UNITES_REFERENCE.armeAttaque
        : UNITES_REFERENCE.bouclier;

      const ctx = estArme ? (estDefense ? "Défense" : "Attaque") : "";
      const labelStatCourant = estArme
        ? estDefense
          ? "points de défense"
          : "points d'attaque"
        : cfg.labelStat;
      const labelStatSingCourant = estArme
        ? estDefense
          ? "point de défense"
          : "point d'attaque"
        : cfg.labelStatSingulier;

      const cfgCourant = {
        ...cfg,
        labelStat: labelStatCourant,
        labelStatSingulier: labelStatSingCourant,
      };

      const res = calculerPourUniteRef(cfgCourant, cleRef, ctx, modeStatArme);

      const niveauxManquants =
        typeof cfg.niveauPonteTotal !== "number" ||
        !Number.isFinite(cfg.niveauPonteTotal) ||
        cfg.niveauPonteTotal < 0;

      const titreRes = niveauxManquants
        ? "Niveaux manquants — cliquer pour actualiser via Construction"
        : estDefense
        ? res.resumeTitre.replace(
            new RegExp(cfg.labelStatSingulier, "g"),
            labelStatSingCourant
          )
        : res.resumeTitre;

      details.setAttribute("data-verdict", res.verdict);
      if (estArme) {
        details.setAttribute("data-stat", modeStatArme);
      }

      const choixHtml = estArme
        ? `<div class="fz_conseilChoix" role="group" aria-label="Type de caractéristique d'Armes">
             <span>Comparer :</span>
             <button type="button" class="fz_conseilBtnStat" data-stat="attaque" aria-pressed="${!estDefense}">l'attaque (Tanks)</button>
             <button type="button" class="fz_conseilBtnStat" data-stat="defense" aria-pressed="${estDefense}">la défense (Tueuses d’élite)</button>
           </div>`
        : "";

      details.innerHTML = `
        <summary class="fz_conseilBandeau">${titreRes}<span class="fz_conseilMaj">↻ MAJ niveaux</span></summary>
        <div class="fz_conseilCorps">
          ${choixHtml}
          <div class="fz_conseilBarres">
            <div class="fz_conseilBarre fz_recherche">
              <div class="fz_conseilBarreTete">
                <span>Recherche niveau ${cfg.niveauCible}</span>
                <span>+${fmt(res.gainRecherche)} ${labelStatCourant}</span>
              </div>
              <div class="fz_conseilPiste"><span style="width:${res.pctRecherche}%"></span></div>
            </div>
            <div class="fz_conseilBarre">
              <div class="fz_conseilBarreTete">
                <span>ou ${fmt(res.refLigne.qte)} ${res.refLigne.pluriel}</span>
                <span>+${fmt(res.refLigne.gainTotal)} ${labelStatCourant}</span>
              </div>
              <div class="fz_conseilPiste"><span style="width:${res.pctPonte}%"></span></div>
            </div>
          </div>
          <p>La recherche coûte ${fmt(cfg.coutOuvrieres)} ouvrières : les repondre prend ${formaterDuree(res.dureePonteSec)}, le temps de pondre ${fmt(res.refLigne.qte)} ${res.refLigne.pluriel} à la place.</p>
          <p>La recherche l'emporte dès ${fmt(res.seuilArmeeBase)} ${labelStatCourant} de base dans l'armée ; ${res.partieArmeeActuelle}</p>
          <details class="fz_conseilUnites">
            <summary>Comparer les unités débloquées</summary>
            <div class="fz_conseilDefile">
              <table class="fz_conseilTableau">
                <thead>
                  <tr>
                    <th>Unité</th>
                    <th>Pondues dans le temps</th>
                    <th>Gain (${labelStatCourant})</th>
                    <th>Recherche comparée</th>
                  </tr>
                </thead>
                <tbody>${res.rowsHtml}</tbody>
              </table>
            </div>
          </details>
          <p class="fz_conseilNote">Gains en ${labelStatCourant} de base, avec le bonus actuel pour les unités pondues, sans XP ni bonus de Dôme ou de Loge (${res.sourceTempsLabel}). Repondre les ouvrières coûte aussi ${fmt(res.nourritureOuvrieres)} nourriture ; Laboratoire et Reine travaillent en parallèle.</p>
        </div>
      `;

      const summaryEl = details.querySelector(".fz_conseilBandeau");
      if (summaryEl && niveauxManquants) {
        summaryEl.addEventListener("click", async (e) => {
          e.preventDefault();
          e.stopPropagation();
          details.open = false;
          if (actualisationEnCours) return;
          actualisationEnCours = true;
          summaryEl.textContent = "Actualisation via Construction...";
          try {
            const resp = await fetch("/construction.php", { credentials: "same-origin" });
            const htmlConstr = resp && resp.ok ? await resp.text() : "";
            const domParser = new DOMParser();
            const docConstr = htmlConstr ? domParser.parseFromString(htmlConstr, "text/html") : null;
            const nivsConstr = docConstr ? extraireNiveauxPonteDepuisDoc(docConstr) : {};
            const cache = chargerCache();
            if (typeof nivsConstr.couveuse === "number" && nivsConstr.couveuse >= 0) {
              cache.couveuseNiveau = nivsConstr.couveuse;
            } else if (typeof cache.couveuseNiveau !== "number") {
              cache.couveuseNiveau = 0;
            }
            if (typeof nivsConstr.solarium === "number" && nivsConstr.solarium >= 0) {
              cache.solariumNiveau = nivsConstr.solarium;
            } else if (typeof cache.solariumNiveau !== "number") {
              cache.solariumNiveau = 0;
            }
            if (typeof cache.tdpNiveau !== "number") {
              const tdpDetecte = detecterTdpActuel();
              cache.tdpNiveau = typeof tdpDetecte === "number" && tdpDetecte >= 0 ? tdpDetecte : 0;
            }
            cache.timestamp = Date.now();
            sauverCache(cache);
          } catch (err) {
            warn("Erreur actualisation via construction.php :", err);
          } finally {
            actualisationEnCours = false;
          }
          await executerSurLaboratoire(true);
        });
      }

      // Relit les niveaux et l'armée à la demande
      const majEl = details.querySelector(".fz_conseilMaj");
      if (majEl && !niveauxManquants) {
        majEl.addEventListener("click", async (e) => {
          e.preventDefault();
          e.stopPropagation();
          if (actualisationEnCours) return;
          actualisationEnCours = true;
          majEl.textContent = "Mise à jour…";
          await executerSurLaboratoire(true);
        });
      }

      details.querySelectorAll(".fz_conseilBtnStat").forEach((btn) => {
        btn.addEventListener("click", (e) => {
          e.preventDefault();
          e.stopPropagation();
          const nouvelleStat = btn.getAttribute("data-stat");
          if (nouvelleStat && nouvelleStat !== modeStatArme) {
            modeStatArme = nouvelleStat;
            rendre();
          }
        });
      });
    }

    details.setStat = (nouvelleStat) => {
      if (nouvelleStat === "attaque" || nouvelleStat === "defense") {
        modeStatArme = nouvelleStat;
        rendre();
      }
    };

    rendre();
    return details;
  }

  function analyserLaboratoire() {
    const resultats = [];
    const candidats = [...document.querySelectorAll("tr.ligneAmelioration, tr, .ligneAmelioration, .amelioration")];
    const vus = new Set();

    for (const el of candidats) {
      if (vus.has(el)) continue;
      const titreEl = el.querySelector("h2, h3") || (el.matches("h2, h3") ? el : null);
      if (!titreEl) continue;

      const titreNorm = normaliser(titreEl.textContent);
      let type = null;

      if (titreNorm.includes("bouclier thoracique")) {
        type = "bouclier";
      } else if (/^armes?$/.test(titreNorm) || titreNorm.startsWith("armes ") || titreNorm.startsWith("arme ")) {
        type = "arme";
      }

      if (!type) continue;

      const conteneur = el.closest("tr") || el.closest(".ligneAmelioration") || el;
      if (vus.has(conteneur)) continue;
      vus.add(conteneur);

      const nivSpan = conteneur.querySelector(".niveau_amelioration");
      const nivTexte = nivSpan ? nivSpan.textContent : conteneur.textContent;
      const matchNiv = nivTexte.match(/niveau\s*(\d+)/i);
      const niveauActuel = matchNiv ? parseInt(matchNiv[1], 10) : 0;

      let coutOuvrieres = 0;
      const divOuvriere = conteneur.querySelector(".cout_amelioration .ouvriere, .ouvriere, [class*='ouvrier']");
      if (divOuvriere) {
        coutOuvrieres = extraireNombre(divOuvriere.textContent);
      }
      if (!coutOuvrieres) {
        const mCout = (conteneur.textContent || "").match(/([\d\s\u00a0\u202f.,]+)\s*ouvri[eè]res?/i);
        if (mCout) coutOuvrieres = extraireNombre(mCout[1]);
      }

      if (coutOuvrieres <= 0) {
        warn("Ligne trouvée mais coût ouvrières non détecté :", titreNorm, conteneur.textContent.slice(0, 120));
        continue;
      }

      resultats.push({
        ancrage: conteneur,
        type,
        niveauActuel,
        niveauCible: niveauActuel + 1,
        coutOuvrieres,
      });
    }

    return resultats;
  }

  function insererBlocSousAncrage(ancrage, bloc) {
    if (ancrage && ancrage.tagName === "TR" && ancrage.parentElement) {
      const trConseil = document.createElement("tr");
      trConseil.className = "fz_conseilLigne";
      const td = document.createElement("td");
      td.colSpan = ancrage.children.length || 4;
      td.appendChild(bloc);
      trConseil.appendChild(td);

      let curseur = ancrage.nextElementSibling;
      while (
        curseur &&
        curseur.classList &&
        (curseur.classList.contains("o_conseilLigne") || curseur.id === "o_rentabiliteEtableLigne")
      ) {
        curseur = curseur.nextElementSibling;
      }

      if (curseur) {
        curseur.insertAdjacentElement("beforebegin", trConseil);
      } else {
        ancrage.insertAdjacentElement("afterend", trConseil);
      }
      return;
    }

    const wrap = document.createElement("div");
    wrap.className = "fz_conseilLigne";
    wrap.appendChild(bloc);
    if (ancrage && ancrage.parentElement) {
      ancrage.insertAdjacentElement("afterend", wrap);
    } else {
      document.body.appendChild(wrap);
    }
  }


  async function executerSurLaboratoire(forcer = false) {
    const path = location.pathname.toLowerCase();
    if (!path.includes("laboratoire")) return;

    injecterStyles();
    const cibles = analyserLaboratoire();
    let donnees = {};
    try {
      donnees = await recupererDonneesJeu(forcer);
    } catch (err) {
      warn("Erreur récupération Armee/Reine, tentative sur cache :", err);
      donnees = chargerCache();
    }

    document.querySelectorAll(".fz_conseilLigne").forEach((el) => el.remove());

    if (!cibles.length) {
      const titres = [...document.querySelectorAll("h2, h3")].map((h) => normaliser(h.textContent));
      warn("Aucune ligne cible détectée sur /laboratoire.php. Titres trouvés :", titres);
      return;
    }

    const reine = donnees.reine && donnees.reine.tempsOuvriereSec > 0
      ? donnees.reine
      : { tempsOuvriereSec: 1, unitesReine: {} };

    const nivsPageLabo = extraireNiveauxPonteDepuisDoc(document);
    const tdpEff = typeof nivsPageLabo.tdp === "number" ? nivsPageLabo.tdp : donnees.tdpNiveau;
    const couvEff = typeof nivsPageLabo.couveuse === "number" ? nivsPageLabo.couveuse : donnees.couveuseNiveau;
    const solEff = typeof nivsPageLabo.solarium === "number" ? nivsPageLabo.solarium : donnees.solariumNiveau;
    const niveauPonteTotal =
      typeof tdpEff === "number" && typeof couvEff === "number" && typeof solEff === "number"
        ? tdpEff + couvEff + solEff
        : null;

    for (const cible of cibles) {
      const bloc = construireBlocConseilArmeBouclier({
        rechercheType: cible.type,
        labelStat: cible.type === "arme" ? "points d'attaque" : "points de vie",
        labelStatSingulier: cible.type === "arme" ? "point d'attaque" : "point de vie",
        niveauActuel: cible.niveauActuel,
        niveauCible: cible.niveauCible,
        coutOuvrieres: cible.coutOuvrieres,
        armee: donnees.armee || {},
        reine,
        niveauPonteTotal,
      });

      insererBlocSousAncrage(cible.ancrage, bloc);
    }
  }

  function mettreAJourCacheDepuisPageCourante() {
    const path = location.pathname.toLowerCase();
    const cache = chargerCache();
    if (path.includes("armee")) {
      cache.armee = parserPageArmee(document);
      cache.timestamp = Date.now();
      sauverCache(cache);
    } else if (path.includes("construction")) {
      const nivsConstrCur = extraireNiveauxPonteDepuisDoc(document);
      let modifie = false;
      if (typeof nivsConstrCur.couveuse === "number" && nivsConstrCur.couveuse >= 0) {
        cache.couveuseNiveau = nivsConstrCur.couveuse;
        modifie = true;
      }
      if (typeof nivsConstrCur.solarium === "number" && nivsConstrCur.solarium >= 0) {
        cache.solariumNiveau = nivsConstrCur.solarium;
        modifie = true;
      }
      if (modifie) {
        cache.timestamp = Date.now();
        sauverCache(cache);
      }
    } else if (path.includes("laboratoire")) {
      const nivsCur = extraireNiveauxPonteDepuisDoc(document);
      let modifie = false;
      if (typeof nivsCur.tdp === "number" && nivsCur.tdp >= 0) {
        cache.tdpNiveau = nivsCur.tdp;
        modifie = true;
      }
      if (typeof nivsCur.couveuse === "number" && nivsCur.couveuse >= 0) {
        cache.couveuseNiveau = nivsCur.couveuse;
        modifie = true;
      }
      if (typeof nivsCur.solarium === "number" && nivsCur.solarium >= 0) {
        cache.solariumNiveau = nivsCur.solarium;
        modifie = true;
      }
      if (modifie) {
        cache.timestamp = Date.now();
        sauverCache(cache);
      }
    } else if (path.includes("reine")) {
      const reinePars = parserPageReine(document);
      cache.reine = reinePars;
      if (typeof reinePars.niveauTableau === "number" && reinePars.niveauTableau >= 0) {
        cache.tdpNiveau = reinePars.niveauTableau;
      }
      cache.timestamp = Date.now();
      sauverCache(cache);
    }
  }

  function verifierEtAfficherLabo(forcer = false) {
    if (!location.pathname.toLowerCase().includes("laboratoire")) return;
    injecterStyles();
    if (!document.querySelector(".fz_conseilLigne") || forcer) {
      executerSurLaboratoire(forcer);
    }
  }

  function observerLaboratoire() {
    if (!location.pathname.toLowerCase().includes("laboratoire")) return;
    if (window.__fzConseilLaboObserver) return;
    let timer = null;
    const obs = new MutationObserver(() => {
      if (!document.querySelector(".fz_conseilLigne")) {
        clearTimeout(timer);
        timer = setTimeout(() => {
          executerSurLaboratoire(false);
        }, 250);
      }
    });
    obs.observe(document.body || document.documentElement, {
      childList: true,
      subtree: true,
    });
    window.__fzConseilLaboObserver = obs;
  }


  function obtenirSuffixeIndex(el) {
    if (!el) return "";
    const id = el.id || el.name || "";
    const m = id.match(/(\d+)$/);
    return m ? m[1] : "";
  }

  function trouverElementsLignePonte(ancrage) {
    const scope =
      (ancrage && ancrage.closest && (ancrage.closest("form, tr, .ligne_ponte, table"))) ||
      ancrage ||
      document;

    const inputTemps =
      scope.querySelector("input[id^='input_cout_temps']") ||
      (ancrage && ancrage.matches && ancrage.matches("input[id^='input_cout_temps']") ? ancrage : null);

    const suffixe = inputTemps ? obtenirSuffixeIndex(inputTemps) : obtenirSuffixeIndex(ancrage);
    const idTemps = `cout_temps${suffixe}`;
    const idInputTemps = `input_cout_temps${suffixe}`;
    const idBtnTemps = `bouton_cout_temps${suffixe}`;
    const idNombre = `cout_nombre${suffixe}`;
    const idInputNombre = `input_cout_nombre${suffixe}`;
    const idBtnNombre = `bouton_cout_nombre${suffixe}`;
    const idNourriture = `cout_nourriture${suffixe}`;
    const idInputNourriture = `input_cout_nourriture${suffixe}`;
    const idBtnNourriture = `bouton_cout_nourriture${suffixe}`;

    const byId = (selId) =>
      (scope.querySelector && scope.querySelector(`#${selId}`)) || document.getElementById(selId);

    return {
      suffixe,
      spanTemps: byId(idTemps) || scope.querySelector("[id^='cout_temps']"),
      inputTemps: inputTemps || byId(idInputTemps),
      btnTemps: byId(idBtnTemps) || scope.querySelector("[id^='bouton_cout_temps']"),
      spanNombre: byId(idNombre) || scope.querySelector("[id^='cout_nombre']"),
      inputNombre: byId(idInputNombre) || scope.querySelector("[id^='input_cout_nombre']"),
      btnNombre: byId(idBtnNombre) || scope.querySelector("[id^='bouton_cout_nombre']"),
      hiddenNombre: byId("nombre_de_ponte") || scope.querySelector("#nombre_de_ponte"),
      spanNourriture: byId(idNourriture) || scope.querySelector("[id^='cout_nourriture']"),
      inputNourriture: byId(idInputNourriture) || scope.querySelector("[id^='input_cout_nourriture']"),
      btnNourriture: byId(idBtnNourriture) || scope.querySelector("[id^='bouton_cout_nourriture']"),
    };
  }

  function trouverTempsUnitairePourLigne(ancrage) {
    let cle = null;
    const ancres = [
      ancrage && ancrage.closest && ancrage.closest("tr"),
      ancrage && ancrage.closest && ancrage.closest("div, li"),
      ancrage && ancrage.closest && ancrage.closest("form"),
      ancrage && ancrage.closest && ancrage.closest("table"),
    ].filter(Boolean);

    for (const el of ancres) {
      const texteComplet = [
        el.textContent || "",
        el.id || "",
        el.className || "",
        ...[...(el.querySelectorAll ? el.querySelectorAll("[alt], [title], [name], [id], h1, h2, h3, h4") : [])]
          .map((n) => `${n.alt || ""} ${n.title || ""} ${n.name || ""} ${n.id || ""} ${n.textContent || ""}`),
      ].join(" ");
      cle = trouverCleUniteDansTexte(normaliser(texteComplet));
      if (cle) break;
    }

    if (!cle && ancrage && ancrage.parentElement) {
      let prev = ancrage.previousElementSibling;
      let steps = 0;
      while (prev && steps < 6) {
        cle = trouverCleUniteDansTexte(normaliser(prev.textContent || ""));
        if (cle) break;
        prev = prev.previousElementSibling;
        steps++;
      }
    }

    const cache = chargerCache();

    const tempsBaseOuvriere = 60;
    const tempsBaseUnites = {
      "jeune soldate naine": 300,
      "soldate naine": 450,
      "naine d'elite": 570,
      "jeune soldate": 740,
      soldate: 1000,
      concierge: 1410,
      artilleuse: 1440,
      "artilleuse d'elite": 1520,
      "soldate d'elite": 1450,
      tank: 1860,
      tueuse: 2740,
      "tueuse d'elite": 2740,
    };

    const tOuv =
      typeof TEMPS_OUVRIERE_SEC_OVERRIDE === "number" && TEMPS_OUVRIERE_SEC_OVERRIDE > 0
        ? TEMPS_OUVRIERE_SEC_OVERRIDE
        : cache.reine && cache.reine.tempsOuvriereSec > 0
        ? cache.reine.tempsOuvriereSec
        : 0;

    if (cle) {
      const infoReine = cache.reine && cache.reine.unitesReine ? cache.reine.unitesReine[cle] : null;
      if (infoReine && infoReine.tempsPonteUniteSec > 0) {
        return { sec: infoReine.tempsPonteUniteSec, cle, info: STATS_UNITES[cle] };
      }
      if (cle === "ouvriere" && tOuv > 0) {
        return { sec: tOuv, cle, info: STATS_UNITES[cle] };
      }
      if (tOuv > 0 && tempsBaseUnites[cle]) {
        return { sec: tOuv * (tempsBaseUnites[cle] / tempsBaseOuvriere), cle, info: STATS_UNITES[cle] };
      }
    }

    if (tOuv > 0) {
      return { sec: tOuv, cle: "ouvriere", info: STATS_UNITES["ouvriere"] };
    }
    return { sec: 1, cle: "ouvriere", info: STATS_UNITES["ouvriere"] };
  }

  function appliquerQuantiteFourmisSurLigne(ancrage, els, qte) {
    const quantiteValide = Math.max(0, Math.floor(Number.isFinite(qte) ? qte : 0));
    const valeurBrute = String(quantiteValide);

    if (els.spanNombre) els.spanNombre.textContent = fmt(quantiteValide);
    if (els.hiddenNombre) els.hiddenNombre.value = valeurBrute;
    if (els.inputNombre) {
      els.inputNombre.value = valeurBrute;
      els.inputNombre.dispatchEvent(new Event("input", { bubbles: true }));
      els.inputNombre.dispatchEvent(new Event("change", { bubbles: true }));
    }

    const scope =
      (ancrage && ancrage.closest && (ancrage.closest("form, tr, .ligne_ponte, table"))) ||
      ancrage ||
      document;

    if (scope && scope.querySelectorAll) {
      scope.querySelectorAll("input[type='hidden'], input[type='text'], input[type='tel'], input[type='number']").forEach((inp) => {
        const cleChamp = `${inp.id || ""} ${inp.name || ""}`.toLowerCase();
        if (
          cleChamp.includes("nombre") ||
          cleChamp.includes("ponte") ||
          cleChamp.includes("qte") ||
          cleChamp.includes("quantite")
        ) {
          if (typeof inp.value === "string" && /[\s\u00a0\u202f]/.test(inp.value)) {
            inp.value = inp.value.replace(/[^\d]/g, "") || valeurBrute;
          }
          if (inp === els.hiddenNombre || inp === els.inputNombre || cleChamp.includes("nombre_de_ponte")) {
            inp.value = valeurBrute;
          }
        }
      });
    }

    const uniteInfo = trouverTempsUnitairePourLigne(ancrage);
    const coutNourritureUnitaire =
      uniteInfo && uniteInfo.info && typeof uniteInfo.info.nourriture === "number"
        ? uniteInfo.info.nourriture
        : 5;
    const totalNourriture = quantiteValide * coutNourritureUnitaire;

    if (els.spanNourriture) els.spanNourriture.textContent = `${fmt(totalNourriture)} `;
    if (els.inputNourriture) {
      els.inputNourriture.value = String(totalNourriture);
      els.inputNourriture.dispatchEvent(new Event("input", { bubbles: true }));
      els.inputNourriture.dispatchEvent(new Event("change", { bubbles: true }));
    }
  }

  function convertirTempsTexteEnFourmisSurLigne(ancrage, els, texteDuree) {
    const secondes = parserDureeSecondes(texteDuree);
    const propre = texteDuree && texteDuree.trim() ? texteDuree.trim() : "";

    if (els.spanTemps) {
      els.spanTemps.textContent = propre || "0s";
    }
    if (els.inputTemps && propre) {
      els.inputTemps.value = propre;
      els.inputTemps.dispatchEvent(new Event("input", { bubbles: true }));
      els.inputTemps.dispatchEvent(new Event("change", { bubbles: true }));
    }

    if (!secondes || secondes <= 0) {
      appliquerQuantiteFourmisSurLigne(ancrage, els, 0);
      return;
    }

    const uniteInfo = trouverTempsUnitairePourLigne(ancrage);
    const secParUnite = uniteInfo && uniteInfo.sec > 0 ? uniteInfo.sec : 1;
    const qte = Math.floor(secondes / secParUnite);
    appliquerQuantiteFourmisSurLigne(ancrage, els, qte);
  }

  function initialiserConversionTempsReine() {
    if (!location.pathname.toLowerCase().includes("reine")) return;
    mettreAJourCacheDepuisPageCourante();
    injecterBoutonSimulateurReine();

    const inputsFourmis = [...document.querySelectorAll("input[id^='input_cout_nombre']")];
    const spansTemps = [...document.querySelectorAll("span[id^='cout_temps']")];
    const inputsTemps = [...document.querySelectorAll("input[id^='input_cout_temps']")];

    const sources = inputsFourmis.length ? inputsFourmis : [...spansTemps, ...inputsTemps];
    const lignesTraitees = new Set();

    for (const srcEl of sources) {
      const els = trouverElementsLignePonte(srcEl);
      const cleLigne =
        (els.inputNombre && (els.inputNombre.id || els.inputNombre.name)) ||
        (els.spanTemps && els.spanTemps.id) ||
        (els.inputTemps && (els.inputTemps.id || els.inputTemps.name)) ||
        els.suffixe ||
        "default";

      if (lignesTraitees.has(cleLigne)) continue;
      lignesTraitees.add(cleLigne);

      const zoneTemps = els.spanTemps || els.inputTemps;
      if (!zoneTemps || !zoneTemps.parentElement) continue;

      const refFourmis =
        els.inputNombre ||
        document.querySelector(`#input_cout_nombre${els.suffixe}`) ||
        document.querySelector("input[id^='input_cout_nombre']") ||
        srcEl;

      const csFourmis = getComputedStyle(refFourmis);
      const rectFourmis = refFourmis.getBoundingClientRect ? refFourmis.getBoundingClientRect() : null;

      const largeur = Math.round((rectFourmis && rectFourmis.width) || parseFloat(csFourmis.width) || 85);
      const hauteur = Math.round((rectFourmis && rectFourmis.height) || parseFloat(csFourmis.height) || 20);

      const appliquerStyleRectangulaireIdentique = (el) => {
        el.readOnly = false;
        el.disabled = false;
        el.style.setProperty("appearance", "none", "important");
        el.style.setProperty("-webkit-appearance", "none", "important");
        el.style.setProperty("position", "relative", "important");
        el.style.setProperty("z-index", "20", "important");
        el.style.setProperty("display", "inline-block", "important");
        el.style.setProperty("visibility", "visible", "important");
        el.style.setProperty("opacity", "1", "important");
        el.style.setProperty("pointer-events", "auto", "important");
        el.style.setProperty("user-select", "text", "important");
        el.style.setProperty("-webkit-user-select", "text", "important");
        el.style.setProperty("width", `${largeur > 0 ? largeur : 85}px`, "important");
        el.style.setProperty("height", `${hauteur > 0 ? hauteur : 20}px`, "important");
        el.style.setProperty("min-width", `${largeur > 0 ? largeur : 85}px`, "important");
        el.style.setProperty("min-height", `${hauteur > 0 ? hauteur : 20}px`, "important");
        el.style.setProperty("padding", "2px 5px", "important");
        el.style.setProperty("margin", "0px", "important");
        el.style.setProperty("font-family", csFourmis.fontFamily || "system-ui, -apple-system, sans-serif", "important");
        el.style.setProperty("font-size", csFourmis.fontSize || "11px", "important");
        el.style.setProperty("font-weight", csFourmis.fontWeight || "400", "important");
        el.style.setProperty("line-height", "16px", "important");
        el.style.setProperty("text-align", "left", "important");
        el.style.setProperty("background-color", "rgb(255, 255, 255)", "important");
        el.style.setProperty("background-image", "none", "important");
        el.style.setProperty("color", "rgb(0, 0, 0)", "important");
        el.style.setProperty("-webkit-text-fill-color", "rgb(0, 0, 0)", "important");
        el.style.setProperty("border", "1px solid rgba(60, 60, 67, 0.6)", "important");
        el.style.setProperty("border-radius", "0px", "important");
        el.style.setProperty("box-sizing", "border-box", "important");
        el.style.setProperty("vertical-align", "middle", "important");
        el.style.setProperty("outline", "none", "important");
        el.style.setProperty("box-shadow", "none", "important");
      };

      const conteneurRef = zoneTemps.parentElement;
      const tempsInitial =
        zoneTemps.tagName === "INPUT"
          ? (zoneTemps.value || "").trim()
          : (zoneTemps.textContent || "").trim();

      if (zoneTemps.tagName === "INPUT") {
        if (document.activeElement !== zoneTemps) {
          zoneTemps.value = tempsInitial;
        }
        appliquerStyleRectangulaireIdentique(zoneTemps);
        if (zoneTemps.dataset.fzChampTempsModifiable === "1") continue;
        zoneTemps.dataset.fzChampTempsModifiable = "1";

        ["click", "mousedown", "touchstart"].forEach((evtName) => {
          zoneTemps.addEventListener(evtName, (evt) => evt.stopPropagation());
        });

        zoneTemps.addEventListener("input", () => {
          const val = zoneTemps.value || "";
          if (val.trim()) {
            convertirTempsTexteEnFourmisSurLigne(conteneurRef, els, val);
          }
        });
      } else {
        let champTempsEditable =
          zoneTemps.nextElementSibling &&
          zoneTemps.nextElementSibling.classList &&
          zoneTemps.nextElementSibling.classList.contains("fz_sablierInlineInput")
            ? zoneTemps.nextElementSibling
            : null;

        if (!champTempsEditable) {
          champTempsEditable = document.createElement("input");
          champTempsEditable.type = "text";
          champTempsEditable.className = "fz_sablierInlineInput";
          champTempsEditable.value = tempsInitial;
          champTempsEditable.placeholder = "1j 12h";
          champTempsEditable.autocomplete = "off";
          champTempsEditable.title = "Modifier le temps (ex. 1j 12h)";
          appliquerStyleRectangulaireIdentique(champTempsEditable);

          zoneTemps.style.setProperty("display", "none", "important");
          zoneTemps.insertAdjacentElement("afterend", champTempsEditable);

          ["click", "mousedown", "touchstart"].forEach((evtName) => {
            champTempsEditable.addEventListener(evtName, (evt) => {
              evt.stopPropagation();
            });
          });

          champTempsEditable.addEventListener("input", () => {
            const val = champTempsEditable.value || "";
            if (val.trim()) {
              convertirTempsTexteEnFourmisSurLigne(conteneurRef, els, val);
            }
          });

          champTempsEditable.addEventListener("keydown", (evt) => {
            evt.stopPropagation();
            if (evt.key === "Enter") {
              evt.preventDefault();
              const val = champTempsEditable.value || "";
              if (val.trim()) {
                convertirTempsTexteEnFourmisSurLigne(conteneurRef, els, val);
              }
            }
          });
        } else if (document.activeElement !== champTempsEditable) {
          appliquerStyleRectangulaireIdentique(champTempsEditable);
          zoneTemps.style.setProperty("display", "none", "important");
        }
      }
    }
  }

  function observerReine() {
    if (!location.pathname.toLowerCase().includes("reine")) return;
    if (window.__fzConseilReineObserver) return;
    let timer = null;
    const obs = new MutationObserver(() => {
      if (document.activeElement && document.activeElement.classList && document.activeElement.classList.contains("fz_sablierInlineInput")) {
        return;
      }
      clearTimeout(timer);
      timer = setTimeout(() => {
        if (document.activeElement && document.activeElement.classList && document.activeElement.classList.contains("fz_sablierInlineInput")) {
          return;
        }
        initialiserConversionTempsReine();
      }, 250);
    });
    obs.observe(document.body || document.documentElement, {
      childList: true,
      subtree: true,
    });
    window.__fzConseilReineObserver = obs;
  }


  function detecterTdpActuel() {
    if (location.pathname.toLowerCase().includes("reine")) {
      const nivTabCourant = extraireNiveauTableauReine(document);
      if (typeof nivTabCourant === "number" && nivTabCourant >= 0) {
        return nivTabCourant;
      }
    }
    const nivLaboCourant = detecterNiveauTechniquePonte();
    if (typeof nivLaboCourant === "number" && nivLaboCourant >= 0) {
      return nivLaboCourant;
    }
    const cache = chargerCache();
    if (cache && cache.reine && typeof cache.reine.niveauTableau === "number" && cache.reine.niveauTableau >= 0) {
      return cache.reine.niveauTableau;
    }
    if (cache && typeof cache.tdpNiveau === "number" && cache.tdpNiveau >= 0) {
      return cache.tdpNiveau;
    }

    return null;
  }

  function obtenirTempsBaseUniteTdp0(cle) {
    const tempsBaseUnites = {
      "ouvriere": 60,
      "jeune soldate naine": 300,
      "soldate naine": 450,
      "naine d'elite": 570,
      "jeune soldate": 740,
      "soldate": 1000,
      "concierge": 1410,
      "artilleuse": 1440,
      "artilleuse d'elite": 1520,
      "soldate d'elite": 1450,
      "tank": 1860,
      "tueuse": 2740,
      "tueuse d'elite": 2740,
    };
    return tempsBaseUnites[cle] || 60;
  }

  function formaterDureeCourte(sec) {
    if (!Number.isFinite(sec) || sec <= 0) return "0s";
    if (sec < 1) {
      if (sec >= 0.01) return `${sec.toFixed(3).replace(".", ",")}s`;
      if (sec >= 0.0001) return `${sec.toFixed(5).replace(".", ",")}s`;
      return `${sec.toFixed(6).replace(".", ",")}s`;
    }
    const total = Math.round(sec);
    const j = Math.floor(total / 86400);
    const h = Math.floor((total % 86400) / 3600);
    const m = Math.floor((total % 3600) / 60);
    const s = total % 60;
    const parts = [];
    if (j > 0) parts.push(`${j}j`);
    if (h > 0) parts.push(`${h}h`);
    if (m > 0) parts.push(`${m}m`);
    if (s > 0 || parts.length === 0) parts.push(`${s}s`);
    return parts.join(" ");
  }

  function ouvrirSimulateurPonte() {
    if (!location.pathname.toLowerCase().includes("reine")) return;

    let modale = document.getElementById("fz_simu_ponte_modale");
    if (modale) {
      modale.style.display = "flex";
      return;
    }

    const cacheCourant = chargerCache();
    const nivsCourantsPage = extraireNiveauxPonteDepuisDoc(document);
    const tdpActuelJeu = detecterTdpActuel();

    function valOuZero(v) {
      return typeof v === "number" && Number.isFinite(v) && v >= 0 ? v : 0;
    }

    const nivTdpInit =
      typeof tdpActuelJeu === "number" && tdpActuelJeu >= 0
        ? tdpActuelJeu
        : valOuZero(cacheCourant && cacheCourant.tdpNiveau);
    const nivCouvInit =
      typeof nivsCourantsPage.couveuse === "number" && nivsCourantsPage.couveuse >= 0
        ? nivsCourantsPage.couveuse
        : valOuZero(cacheCourant && cacheCourant.couveuseNiveau);
    const nivSolInit =
      typeof nivsCourantsPage.solarium === "number" && nivsCourantsPage.solarium >= 0
        ? nivsCourantsPage.solarium
        : valOuZero(cacheCourant && cacheCourant.solariumNiveau);

    let niveauTotal = nivTdpInit + nivCouvInit + nivSolInit;
    const clesUnites = Object.keys(STATS_UNITES);

    // Formule officielle de ponte Fourmizzz :
    // TDP_f = TDP_i * 0,9^(TP + C + S)
    // où TDP_i est le temps de ponte de base de l'unité en secondes (ex. 2740s pour Tueuse d'élite)
    function obtenirTempsBaseCalibreTdp0(cle) {
      return obtenirTempsBaseUniteTdp0(cle);
    }

    function obtenirTempsUnitairePourNiveau(cle, niv) {
      const tempsBase = obtenirTempsBaseUniteTdp0(cle);
      const n = Math.max(0, Number(niv) || 0);
      return tempsBase * Math.pow(0.9, n);
    }

const etatLignes = {};
    for (const cle of clesUnites) {
      const tInit = obtenirTempsUnitairePourNiveau(cle, niveauTotal);
      etatLignes[cle] = {
        nombre: 1,
        tempsSec: tInit,
        dernierChampModifie: "nombre",
      };
    }

    fzInjecterThemeFenetres();
    modale = document.createElement("div");
    modale.id = "fz_simu_ponte_modale";
    modale.className = "fz-fond";
    modale.style.cssText = [
      "display:flex",
      "align-items:center",
      "justify-content:center",
      "padding:8px",
      "z-index:2147483645",
    ].join(";");

    const fenetre = document.createElement("div");
    fenetre.className = "fz-panneau fz-panneau-auto";
    fenetre.style.cssText = [
      "position:relative",
      "top:auto",
      "left:auto",
      "right:auto",
      "margin:0",
      "width:min(94vw, 580px)",
      "max-width:580px",
    ].join(";");

    const header = document.createElement("div");
    header.className = "fz-entete";

    const titreSpan = document.createElement("strong");
    titreSpan.className = "fz-titre";
    titreSpan.textContent = "Simulateur de ponte";

    const btnFermer = document.createElement("button");
    btnFermer.type = "button";
    btnFermer.className = "fz-bouton fz-fermer";
    btnFermer.textContent = "Fermer";
    btnFermer.title = "Fermer";
    btnFermer.addEventListener("click", () => {
      modale.style.display = "none";
    });

    header.appendChild(titreSpan);
    header.appendChild(btnFermer);

    const corps = document.createElement("div");
    corps.className = "fz-corps";

    const barreTdp = document.createElement("div");
    barreTdp.className = "fz-bloc";
    barreTdp.style.cssText = [
      "display:flex",
      "align-items:center",
      "justify-content:space-between",
      "gap:8px",
      "font-size:12px",
      "flex-wrap:wrap",
      "margin-bottom:8px",
    ].join(";");

    const labelNiv = document.createElement("label");
    labelNiv.htmlFor = "fz_simu_tdp_input";
    labelNiv.textContent = "Niveau (TDP + Couveuse + Solarium) :";
    labelNiv.style.fontWeight = "bold";

    const controleNiv = document.createElement("div");
    controleNiv.style.cssText = "display:inline-flex;align-items:center;gap:4px;";

    const btnMoinsNiv = document.createElement("button");
    btnMoinsNiv.type = "button";
    btnMoinsNiv.className = "fz-bouton";
    btnMoinsNiv.textContent = "▼";
    btnMoinsNiv.title = "Diminuer le niveau";
    btnMoinsNiv.style.cssText = "padding:4px 9px;min-height:28px;font-size:11px;";

    const inputNiveau = document.createElement("input");
    inputNiveau.id = "fz_simu_tdp_input";
    inputNiveau.type = "number";
    inputNiveau.min = "0";
    inputNiveau.max = "500";
    inputNiveau.value = String(niveauTotal);
    inputNiveau.title = "Somme auto de TDP + Couveuse + Solarium, modifiable à la main";
    inputNiveau.style.cssText =
      "width:68px;padding:4px 6px;font-size:12px;font-weight:bold;text-align:center;";

    const btnPlusNiv = document.createElement("button");
    btnPlusNiv.type = "button";
    btnPlusNiv.className = "fz-bouton";
    btnPlusNiv.textContent = "▲";
    btnPlusNiv.title = "Augmenter le niveau";
    btnPlusNiv.style.cssText = "padding:4px 9px;min-height:28px;font-size:11px;";

    const zoneGaucheNiv = document.createElement("div");
    zoneGaucheNiv.style.cssText = "display:flex;align-items:center;gap:6px;flex-wrap:wrap;";
    controleNiv.appendChild(btnMoinsNiv);
    controleNiv.appendChild(inputNiveau);
    controleNiv.appendChild(btnPlusNiv);
    zoneGaucheNiv.appendChild(labelNiv);
    zoneGaucheNiv.appendChild(controleNiv);

    const bonusInfo = document.createElement("span");
    bonusInfo.style.cssText = "font-size:11.5px;font-weight:bold;color:#38240e;white-space:nowrap;";

    barreTdp.appendChild(zoneGaucheNiv);
    barreTdp.appendChild(bonusInfo);

    const wrapTable = document.createElement("div");
    wrapTable.className = "fz-table-scroll";
    wrapTable.style.cssText = "margin-bottom:10px;border:1px solid #88602c;border-radius:10px;background:rgba(255,244,217,.45);";

    const table = document.createElement("table");
    table.style.cssText = "width:100%;border-collapse:collapse;font-size:12px;margin:0;";

    table.innerHTML = `
      <thead>
        <tr style="background:linear-gradient(180deg,#f4d58b,#d6a54b 48%,#b78330);color:#38240e;text-align:left;">
          <th style="padding:6px 8px;border-bottom:1px solid #88602c;text-align:left;">Unité</th>
          <th style="padding:6px 8px;border-bottom:1px solid #88602c;text-align:right;">Nombre</th>
          <th style="padding:6px 8px;border-bottom:1px solid #88602c;text-align:right;">Temps</th>
        </tr>
      </thead>
      <tbody></tbody>
    `;

    const tbody = table.querySelector("tbody");
    const refsInputs = {};

    for (const cle of clesUnites) {
      const info = STATS_UNITES[cle];
      const tr = document.createElement("tr");
      tr.style.borderBottom = "1px solid rgba(136,96,44,0.28)";

      const tdUnite = document.createElement("td");
      tdUnite.textContent = info.nom;
      tdUnite.style.cssText = "padding:5px 8px;font-weight:bold;color:#38240e;white-space:normal;";

      const tdNombre = document.createElement("td");
      tdNombre.style.cssText = "padding:4px 6px;text-align:right;";

      const inpNombre = document.createElement("input");
      inpNombre.type = "text";
      inpNombre.value = String(etatLignes[cle].nombre);
      inpNombre.style.cssText =
        "width:92px;max-width:100%;padding:4px 6px;font-size:12px;text-align:right;";

      const tdTemps = document.createElement("td");
      tdTemps.style.cssText = "padding:4px 6px;text-align:right;";

      const inpTemps = document.createElement("input");
      inpTemps.type = "text";
      inpTemps.value = formaterDureeCourte(etatLignes[cle].tempsSec);
      inpTemps.style.cssText =
        "width:110px;max-width:100%;padding:4px 6px;font-size:12px;";

      tdNombre.appendChild(inpNombre);
      tdTemps.appendChild(inpTemps);
      tr.appendChild(tdUnite);
      tr.appendChild(tdNombre);
      tr.appendChild(tdTemps);
      tbody.appendChild(tr);

      refsInputs[cle] = { inpNombre, inpTemps };

      inpNombre.addEventListener("input", () => {
        const qte = extraireNombre(inpNombre.value);
        const tUnite = obtenirTempsUnitairePourNiveau(cle, niveauTotal);
        const totalSec = qte * tUnite;
        etatLignes[cle].nombre = qte;
        etatLignes[cle].tempsSec = totalSec;
        etatLignes[cle].dernierChampModifie = "nombre";
        if (document.activeElement !== inpTemps) {
          inpTemps.value = formaterDureeCourte(totalSec);
        }
      });

      inpTemps.addEventListener("input", () => {
        const sec = parserDureeSecondes(inpTemps.value);
        const tUnite = Math.max(0.0000001, obtenirTempsUnitairePourNiveau(cle, niveauTotal));
        const qte = sec > 0 ? Math.floor(sec / tUnite) : 0;
        etatLignes[cle].tempsSec = sec;
        etatLignes[cle].nombre = qte;
        etatLignes[cle].dernierChampModifie = "temps";
        if (document.activeElement !== inpNombre) {
          inpNombre.value = String(qte);
        }
      });
    }

    function mettreAJourSelonNiveau(nouveauNiv) {
      if (typeof nouveauNiv === "number") {
        niveauTotal = Math.max(0, Math.floor(nouveauNiv));
        if (document.activeElement !== inputNiveau) {
          inputNiveau.value = String(niveauTotal);
        }
      } else {
        const raw = String(inputNiveau.value || "").trim();
        if (raw === "") {
          bonusInfo.textContent = "Vitesse : ×1,0";
          return;
        }
        const val = parseInt(raw, 10);
        niveauTotal = Number.isFinite(val) && val >= 0 ? val : 0;
      }

      const mult = Math.pow(0.9, Math.max(0, niveauTotal));
      bonusInfo.textContent = `0,9^${niveauTotal} = ${(mult * 100).toFixed(4).replace(".", ",")}%`;

      for (const cle of clesUnites) {
        const tUnite = obtenirTempsUnitairePourNiveau(cle, niveauTotal);
        const st = etatLignes[cle];
        const { inpNombre, inpTemps } = refsInputs[cle];

        const totalSec = st.nombre * tUnite;
        st.tempsSec = totalSec;
        if (document.activeElement !== inpTemps) {
          inpTemps.value = formaterDureeCourte(totalSec);
        }
        if (document.activeElement !== inpNombre) {
          inpNombre.value = String(st.nombre);
        }
      }
      if (typeof calculerNiveauDepuisTroupesEtDuree === "function") {
        calculerNiveauDepuisTroupesEtDuree();
      }
    }

    btnMoinsNiv.addEventListener("click", () => {
      const cur = parseInt(inputNiveau.value, 10);
      const base = Number.isFinite(cur) && cur >= 0 ? cur : niveauTotal;
      mettreAJourSelonNiveau(Math.max(0, base - 1));
    });

    btnPlusNiv.addEventListener("click", () => {
      const cur = parseInt(inputNiveau.value, 10);
      const base = Number.isFinite(cur) && cur >= 0 ? cur : niveauTotal;
      mettreAJourSelonNiveau(base + 1);
    });

    inputNiveau.addEventListener("input", () => mettreAJourSelonNiveau());
    inputNiveau.addEventListener("change", () => {
      const val = parseInt(inputNiveau.value, 10);
      mettreAJourSelonNiveau(Number.isFinite(val) && val >= 0 ? val : 0);
    });

    const blocTdpInverse = document.createElement("div");
    blocTdpInverse.className = "fz-carte";
    blocTdpInverse.style.cssText = [
      "padding:10px",
      "font-size:12px",
      "display:flex",
      "flex-direction:column",
      "align-items:stretch",
      "text-align:left",
      "gap:8px",
    ].join(";");

    const titreInverse = document.createElement("div");
    titreInverse.textContent = "Trouver le niveau depuis troupes + durée";
    titreInverse.style.cssText = "font-weight:bold;color:#38240e;";

    const ligneChampsInverse = document.createElement("div");
    ligneChampsInverse.style.cssText = "display:flex;align-items:center;gap:6px;flex-wrap:wrap;";

    const selectUniteInv = document.createElement("select");
    selectUniteInv.style.cssText =
      "padding:4px 6px;font-size:12px;max-width:165px;";
    for (const cle of clesUnites) {
      const opt = document.createElement("option");
      opt.value = cle;
      opt.textContent = STATS_UNITES[cle].nom;
      if (cle === "tueuse d'elite") opt.selected = true;
      selectUniteInv.appendChild(opt);
    }

    const inpQteInv = document.createElement("input");
    inpQteInv.type = "text";
    inpQteInv.placeholder = "Nombre";
    inpQteInv.value = "";
    inpQteInv.style.cssText =
      "width:105px;padding:4px 6px;font-size:12px;text-align:right;";

    function creerCaseDuree(labelTxt, valInit, largeurPx = 46) {
      const wrap = document.createElement("span");
      wrap.style.cssText = "display:inline-flex;align-items:center;gap:3px;";
      const inp = document.createElement("input");
      inp.type = "number";
      inp.min = "0";
      inp.step = "any";
      inp.value = String(valInit);
      inp.title = labelTxt;
      inp.style.cssText = `width:${largeurPx}px;padding:4px 4px;font-size:12px;text-align:right;`;
      const lbl = document.createElement("span");
      lbl.textContent = labelTxt;
      lbl.style.cssText = "font-size:11px;color:#38240e;font-weight:600;";
      wrap.appendChild(inp);
      wrap.appendChild(lbl);
      return { wrap, inp };
    }

    const caseJours = creerCaseDuree("j", "", 48);
    const caseHeures = creerCaseDuree("h", "", 48);
    const caseMinutes = creerCaseDuree("m", "", 50);
    const caseSecondes = creerCaseDuree("s", "", 50);

    const ligneResultatInv = document.createElement("div");
    ligneResultatInv.style.cssText = "display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;";

    const resultatNivSpan = document.createElement("span");
    resultatNivSpan.style.cssText = "font-weight:bold;color:#38240e;";

    const btnAppliquerNiv = document.createElement("button");
    btnAppliquerNiv.type = "button";
    btnAppliquerNiv.className = "fz-bouton";
    btnAppliquerNiv.textContent = "Appliquer ce niveau";
    btnAppliquerNiv.style.cssText = "padding:5px 10px;font-size:12px;";

    let dernierNivCalcule = null;

    function lireSecondesCasesInverse() {
      const j = Math.max(0, parseFloat(String(caseJours.inp.value || "0").replace(",", ".")) || 0);
      const h = Math.max(0, parseFloat(String(caseHeures.inp.value || "0").replace(",", ".")) || 0);
      const m = Math.max(0, parseFloat(String(caseMinutes.inp.value || "0").replace(",", ".")) || 0);
      const s = Math.max(0, parseFloat(String(caseSecondes.inp.value || "0").replace(",", ".")) || 0);
      return j * 86400 + h * 3600 + m * 60 + s;
    }

    function calculerNiveauDepuisTroupesEtDuree() {
      const cle = selectUniteInv.value || "tueuse d'elite";
      const qte = extraireNombre(inpQteInv.value);
      const sec = lireSecondesCasesInverse();
      const base0 = obtenirTempsBaseCalibreTdp0(cle);

      if (!qte || qte <= 0) {
        dernierNivCalcule = null;
        resultatNivSpan.textContent = "Niveau : — (indique un nombre > 0)";
        return;
      }
      if (!sec || sec <= 0) {
        dernierNivCalcule = null;
        resultatNivSpan.textContent = "Niveau : — (indique une durée > 0)";
        return;
      }
      if (!base0 || base0 <= 0) {
        dernierNivCalcule = null;
        resultatNivSpan.textContent = "Niveau : —";
        return;
      }

      const tUnit = sec / qte;
      const ratio = tUnit / base0;
      const nivCalc = ratio > 0 ? Math.log(ratio) / Math.log(0.9) : NaN;

      if (!Number.isFinite(nivCalc)) {
        dernierNivCalcule = null;
        resultatNivSpan.textContent = "Niveau : —";
        return;
      }

      if (nivCalc < 0) {
        dernierNivCalcule = 0;
        resultatNivSpan.textContent = `Niveau : < 0 (${nivCalc.toFixed(1).replace(".", ",")})`;
        return;
      }

      dernierNivCalcule = Math.round(nivCalc);
      const exactTxt = nivCalc.toFixed(1).replace(".", ",");
      resultatNivSpan.textContent = `Niveau trouvé : ${exactTxt} (≈ ${dernierNivCalcule})`;
    }

    selectUniteInv.addEventListener("change", calculerNiveauDepuisTroupesEtDuree);
    inpQteInv.addEventListener("input", calculerNiveauDepuisTroupesEtDuree);
    inpQteInv.addEventListener("change", calculerNiveauDepuisTroupesEtDuree);
    [caseJours.inp, caseHeures.inp, caseMinutes.inp, caseSecondes.inp].forEach((inp) => {
      inp.addEventListener("input", calculerNiveauDepuisTroupesEtDuree);
      inp.addEventListener("change", calculerNiveauDepuisTroupesEtDuree);
    });

    btnAppliquerNiv.addEventListener("click", () => {
      if (typeof dernierNivCalcule === "number" && dernierNivCalcule >= 0) {
        mettreAJourSelonNiveau(dernierNivCalcule);
      }
    });

    ligneChampsInverse.appendChild(selectUniteInv);
    ligneChampsInverse.appendChild(inpQteInv);
    ligneChampsInverse.appendChild(caseJours.wrap);
    ligneChampsInverse.appendChild(caseHeures.wrap);
    ligneChampsInverse.appendChild(caseMinutes.wrap);
    ligneChampsInverse.appendChild(caseSecondes.wrap);
    ligneResultatInv.appendChild(resultatNivSpan);
    ligneResultatInv.appendChild(btnAppliquerNiv);
    blocTdpInverse.appendChild(titreInverse);
    blocTdpInverse.appendChild(ligneChampsInverse);
    blocTdpInverse.appendChild(ligneResultatInv);

    mettreAJourSelonNiveau(niveauTotal);
    calculerNiveauDepuisTroupesEtDuree();

    wrapTable.appendChild(table);
    corps.appendChild(barreTdp);
    corps.appendChild(wrapTable);
    corps.appendChild(blocTdpInverse);
    fenetre.appendChild(header);
    fenetre.appendChild(corps);
    modale.appendChild(fenetre);

    modale.addEventListener("click", (e) => {
      if (e.target === modale) {
        modale.style.display = "none";
      }
    });

    document.body.appendChild(modale);

    Promise.all([
      fetch("/laboratoire.php", { credentials: "same-origin" }).then((r) => (r && r.ok ? r.text() : "")),
      fetch("/construction.php", { credentials: "same-origin" }).then((r) => (r && r.ok ? r.text() : "")),
    ])
      .then(([htmlLabo, htmlConstr]) => {
        const domParser = new DOMParser();
        const docLabo = htmlLabo ? domParser.parseFromString(htmlLabo, "text/html") : null;
        const docConstr = htmlConstr ? domParser.parseFromString(htmlConstr, "text/html") : null;
        const nivsLabo = docLabo ? extraireNiveauxPonteDepuisDoc(docLabo) : {};
        const nivsConstr = docConstr ? extraireNiveauxPonteDepuisDoc(docConstr) : {};
        const c = chargerCache();
        const tdpVal =
          typeof nivsLabo.tdp === "number" && nivsLabo.tdp >= 0
            ? nivsLabo.tdp
            : typeof tdpActuelJeu === "number" && tdpActuelJeu >= 0
            ? tdpActuelJeu
            : valOuZero(c.tdpNiveau);
        const couvVal =
          typeof nivsConstr.couveuse === "number" && nivsConstr.couveuse >= 0
            ? nivsConstr.couveuse
            : typeof nivsLabo.couveuse === "number" && nivsLabo.couveuse >= 0
            ? nivsLabo.couveuse
            : nivCouvInit;
        const solVal =
          typeof nivsConstr.solarium === "number" && nivsConstr.solarium >= 0
            ? nivsConstr.solarium
            : typeof nivsLabo.solarium === "number" && nivsLabo.solarium >= 0
            ? nivsLabo.solarium
            : nivSolInit;

        c.tdpNiveau = tdpVal;
        c.couveuseNiveau = couvVal;
        c.solariumNiveau = solVal;
        c.timestamp = Date.now();
        sauverCache(c);

        log("Niveaux ponte (TDP, Couveuse, Solarium) :", { tdpVal, couvVal, solVal });
        inputNiveau.title = `TDP: ${tdpVal} + Couveuse: ${couvVal} + Solarium: ${solVal} (modifiable à la main)`;
        const sommeLabo = tdpVal + couvVal + solVal;
        if (document.activeElement !== inputNiveau && sommeLabo !== niveauTotal) {
          mettreAJourSelonNiveau(sommeLabo);
        }
      })
      .catch(() => {});
  }


  function injecterBoutonSimulateurReine() {
    if (!location.pathname.toLowerCase().includes("reine")) return;
    const h4 = document.querySelector("#centre > h4") || document.querySelector("#centre h4");
    if (!h4 || !h4.parentElement) return;

    let ligne = document.getElementById("fz_ligne_pontes_header");
    if (!ligne) {
      ligne = document.createElement("div");
      ligne.id = "fz_ligne_pontes_header";
      h4.parentElement.insertBefore(ligne, h4);
      ligne.appendChild(h4);
    }

    let btn = document.getElementById("fz_btn_simulateur_ponte");
    if (!btn) {
      btn = document.createElement("button");
      btn.id = "fz_btn_simulateur_ponte";
      btn.type = "button";
      btn.textContent = "Simulateur de ponte";
      btn.addEventListener("click", (e) => {
        e.preventDefault();
        e.stopPropagation();
        ouvrirSimulateurPonte();
      });
      ligne.appendChild(btn);
    }

    ligne.style.cssText = [
      "display:flex",
      "align-items",
      "justify-content:space-between",
      "gap:8px",
      "width:100%",
      "margin:6px 0 8px 0",
      "box-sizing:border-box",
    ].join(";");

    h4.style.setProperty("display", "inline-block", "important");
    h4.style.setProperty("margin", "0", "important");

    btn.style.cssText = [
      "display:inline-block",
      "margin-left:auto",
      "padding:5px 11px",
      "background:#D8C58A",
      "color:#000",
      "border:1px solid #A8945A",
      "border-radius:8px",
      "font-family:Verdana,Tahoma,sans-serif",
      "font-size:11.5px",
      "font-weight:bold",
      "line-height:1.25",
      "vertical-align:middle",
      "cursor:pointer",
      "white-space:nowrap",
      "flex-shrink:0",
      "box-shadow:none",
    ].join(";");
  }

  function demarrer() {
    if (partie === "labo") {
      injecterStyles();
      mettreAJourCacheDepuisPageCourante();
      executerSurLaboratoire(false);
      observerLaboratoire();
      window.addEventListener("load", () => {
        observerLaboratoire();
        setTimeout(() => verifierEtAfficherLabo(false), 300);
        setTimeout(() => verifierEtAfficherLabo(false), 1200);
      });
    } else {
      mettreAJourCacheDepuisPageCourante();
      initialiserConversionTempsReine();
      observerReine();
      window.addEventListener("load", () => {
        setTimeout(() => { injecterBoutonSimulateurReine(); initialiserConversionTempsReine(); }, 300);
      });
    }
  }

  demarrer();
}
lancer('PREVISIONS', () => outilsLaboReine("labo"));
lancer('PONTE', () => outilsLaboReine("reine"));


/* ════════════════════════════════════════════════════════════════════════════
   MODULE CHASSEURS — File de chasse, stats armée, synchro/flood et multiflood
   ════════════════════════════════════════════════════════════════════════════ */
lancer('CHASSEURS', function () {
    "use strict";
    /* ---------------- Reglages ---------------- */
    var ID_SUJET = "404937";                         // sujet forum "Position dans la chienne..." (ID du topic)
    var COULEUR_ROUGE = "rgba(220, 60, 60, 0.45)";   // retours postes
    var COULEUR_VERT  = "rgba(60, 180, 75, 0.45)";   // a flooder (au-dessus de moi)
    var TOUJOURS = false;                            // true = colorier la page Membres meme sans le bouton Chasseurs
    var METHODE_FLOOD_DEFAUT = 1;                    // page Attaquer : 0 Standard, 1 Optimisee, 2 Uniforme, 3 Degressive
    var UNITE_SONDE = 1;                             // page Attaquer : nombre d'unites envoyees par le bouton "Sonder" (1re unite disponible)
    /* ---------------- Analyse du message (fonctions pures) ---------------- */
    class AnalyseChasseurs {
        static analyser(texte){
            var res = {file: [], retours: []}, section = "file";
            var re = /^\s*(⬆️?|↑)?\s*(.+?)\s*:\s*([\d ]+?)\s*cm\s*(?:²|2)\s*le\s*(\d{1,2})\/(\d{1,2})\/(\d{2,4})/i;
            String(texte).replace(/[   ]/g, " ").split(/\r?\n/).forEach(function(ligne){
                if (/retours?\s+post/i.test(ligne)){ section = "retours"; return; }
                if (/historique/i.test(ligne)){ section = "historique"; return; }
                var m = ligne.match(re);
                if (!m || !res[section]) return;
                res[section].push({pseudo: m[2].trim(), fleche: !!m[1]});
            });
            return res;
        }
        static classer(donnees, moi){
            var rouge = {}, vert = {}, rangs = {}, numero = 0, me = String(moi).trim().toLowerCase();
            donnees.retours.forEach(function(j){ rouge[j.pseudo.toLowerCase()] = true; });
            var idx = -1;
            donnees.file.forEach(function(j, i){ if (idx < 0 && j.pseudo.toLowerCase() == me) idx = i; });
            var fin = idx >= 0 ? idx : donnees.file.length;   // pas dans la liste = virtuellement tout en bas
            donnees.file.slice(0, fin).forEach(function(j){
                var p = j.pseudo.toLowerCase();
                if (j.fleche && !rouge[p] && !vert[p]) {
                    vert[p] = true;
                    rangs[p] = ++numero;
                }
            });
            return {rouge: rouge, vert: vert, rangs: rangs, trouve: idx >= 0};
        }
    }
    const analyser = AnalyseChasseurs.analyser.bind(AnalyseChasseurs);
    const classer = AnalyseChasseurs.classer.bind(AnalyseChasseurs);
    /* ---------------- fin fonctions pures ---------------- */
    var pseudoEl = document.querySelector("#pseudo");
    if (!pseudoEl) return;   // pas connecte
    var MOI = pseudoEl.textContent.trim();
    /* ---------------- Bouton dans le menu Alliance ---------------- */
    var ICONE_CHASSEURS_SVG = '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-target preview-icon"><circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="2"/></svg>';
    var ICONE_CHASSEURS = "data:image/svg+xml;utf8," + encodeURIComponent(ICONE_CHASSEURS_SVG);
    function ajouterBouton(){
        var menu = document.getElementById("menuAlliance");
        if (!menu || document.getElementById("fz_boutonChasseurs") || document.getElementById("o_boutonChasseurs")) return;
        var a = menu.querySelector("a.boutonMembres, a[href='alliance.php?Membres']");
        var li = document.createElement("li");
        li.id = "fz_boutonChasseurs";
        li.innerHTML = '<a class="boutonMembres" href="alliance.php?Membres#chasseurs"><span style="background:#fff!important;-webkit-mask:url(' + ICONE_CHASSEURS + ') center/contain no-repeat;mask:url(' + ICONE_CHASSEURS + ') center/contain no-repeat;min-width:18px;min-height:18px"></span>Chasseurs</a>';
        var dernierLi = menu.querySelector("li:last-child");
        if (dernierLi && dernierLi.parentNode === menu) {
            menu.appendChild(li);
        } else if (a && a.parentNode && a.parentNode.parentNode) {
            a.parentNode.parentNode.insertBefore(li, a.parentNode.nextSibling);
        } else {
            menu.appendChild(li);
        }
        if (a) couleurBouton(a, li.querySelector("span"));
    }
    /* Couleur de l'icone = couleur moyenne de l'icone du bouton Membres voisin (repli : couleur du texte) */
    function couleurBouton(modele, cible){
        function appliquer(c){ if (c) cible.style.setProperty("background", c, "important"); }
        function repli(){ appliquer(getComputedStyle(modele).color); }
        try{
            var sp = modele.querySelector("span"), cs = getComputedStyle(sp || modele);
            var m = cs.backgroundImage.match(/url\(["']?(.+?)["']?\)/);
            if (!m) return repli();
            var img = new Image();
            img.onload = function(){
                try{
                    var w = Math.max(1, Math.round(sp ? sp.offsetWidth : 0)) , h = Math.max(1, Math.round(sp ? sp.offsetHeight : 0));
                    var pos = cs.backgroundPosition.split(" ").map(parseFloat);
                    var ox = isNaN(pos[0]) ? 0 : pos[0], oy = isNaN(pos[1]) ? 0 : pos[1];
                    if (w < 4 || h < 4 || w > img.width || h > img.height){ w = img.width; h = img.height; ox = 0; oy = 0; }
                    var cv = document.createElement("canvas"); cv.width = w; cv.height = h;
                    var cx = cv.getContext("2d"); cx.drawImage(img, ox, oy);
                    var d = cx.getImageData(0, 0, w, h).data, r = 0, g = 0, b = 0, n = 0;
                    for (var i = 0; i < d.length; i += 4) if (d[i + 3] > 200){ r += d[i]; g += d[i + 1]; b += d[i + 2]; n++; }
                    if (!n) return repli();
                    appliquer("rgb(" + Math.round(r / n) + "," + Math.round(g / n) + "," + Math.round(b / n) + ")");
                }catch(e){ repli(); }
            };
            img.onerror = repli;
            img.src = m[1];
        }catch(e){ repli(); }
    }
    ajouterBouton();
    var tBtn = null;
    new MutationObserver(function(){ clearTimeout(tBtn); tBtn = setTimeout(ajouterBouton, 100); })
        .observe(document.body, {childList: true, subtree: true});
    /* ---------------- Page Armee : total des troupes + stats (reprise d'Outiiil) ----------------
    - Total des unites dans le titre "Troupes en Garnison (...)"
    - Lignes Vie / Degats en Attaque / Degats en Defense (avec bonus), Consommation journaliere
        (clic sur une ligne = bascule avec/sans bonus : AB / HB)
    - Temps HOF et temps relatif
    Les niveaux (bouclier, armes, ponte) sont lus sur laboratoire.php et construction.php (cache 10 min). */
    var COUT_UNITE = FZ_UNITES.COUT;       // JSN ... TE
    var VIE_UNITE = FZ_UNITES.VIE;
    var ATT_UNITE = FZ_UNITES.ATT;
    var DEF_UNITE = FZ_UNITES.DEF;
    var TEMPS_UNITE = FZ_UNITES.TEMPS;
    var NOMS_METHODE = ["Standard", "Optimisée", "Uniforme", "Dégressive"];
    var ORDRE_POST = [1, 2, 3, 4, 5, 6, 14, 7, 8, 9, 10, 13, 11, 12];   // rang interne de l'unite -> champ uniteN du formulaire
    var NOMS_UNITE = [
        "Jeune Soldate Naine",    // 0
        "Soldate Naine",          // 1
        "Naine d’Élite",          // 2
        "Jeune Soldate",          // 3
        "Soldate",                // 4
        "Concierge",              // 5
        "Concierge d’Élite",      // 6
        "Artilleuse",             // 7
        "Artilleuse d’Élite",     // 8
        "Soldate d’Élite",        // 9
        "Tank",                   // 10
        "Tank d’Élite",           // 11
        "Tueuse",                 // 12
        "Tueuse d’Élite"          // 13
    ];
    var MOIS_FR = ["janv.", "févr.", "mars", "avr.", "mai", "juin", "juil.", "août", "sept.", "oct.", "nov.", "déc."];
    var IMG_VIE    = "<img src='images/icone/icone_coeur.gif' height='18' width='18' style='vertical-align:middle'>";
    var IMG_POMME  = "<img src='images/icone/icone_pomme.gif' alt='Nourriture' title='Consommation Journalière' height='18' style='vertical-align:middle'>";
    var IMG_ATT_A  = "<img src='images/icone/icone_degat_attaque.gif' alt='Dégâts en attaque :' title='Dégâts en attaque :' height='18' style='vertical-align:middle'>";
    var IMG_DEF_A  = "<img src='images/icone/icone_degat_defense.gif' alt='Dégâts en défense :' title='Dégâts en défense :' height='18' style='vertical-align:middle'>";
    class CalculArmee {
        static formater(n){ return String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, " "); }
        static sommeStat(unites, tab){ return unites.reduce(function(acc, v, i){ return acc + v * tab[i]; }, 0); }
        static sommeUnites(unites){ return unites.reduce(function(acc, v){ return acc + Math.ceil(v); }, 0); }
        static tempsPonte(unites, tdp){ return unites.reduce(function(acc, v, i){ return acc + v * TEMPS_UNITE[i] * Math.pow(0.9, tdp); }, 0); }
        static consommation(unites, lieu){ return sommeStat(unites, COUT_UNITE) * 0.05 * lieu; }
        static vieTotale(unites, bouclier, lieu, niveauLieu){
            var base = sommeStat(unites, VIE_UNITE), v = base + Math.round(base * bouclier / 10);
            if (lieu == 1) v += Math.round(base * ((niveauLieu + 2) / 20));        // Dome
            else if (lieu == 2) v += Math.round(base * (((niveauLieu + 2) * 3) / 20)); // Loge
            return v;
        }
        static statTotale(unites, tab, armes){ var base = sommeStat(unites, tab); return base + Math.round(base * armes / 10); }
        static dureeCourte(sec){
            sec = Math.floor(sec);
            if (!(sec > 0)) return "0 sec";
            var a = Math.floor(sec / 31556952); sec -= a * 31556952;
            var j = Math.floor(sec / 86400);    sec -= j * 86400;
            var h = Math.floor(sec / 3600);     sec -= h * 3600;
            var m = Math.floor(sec / 60);       sec -= m * 60;
            var p = [];
            if (a) p.push(a + "A"); if (j) p.push(j + "J"); if (h) p.push(h + "h"); if (m) p.push(m + "m"); if (sec) p.push(sec + "s");
            if (p.length > 4) return p.slice(0, p.length - 3).join(" ");
            if (p.length > 3) return p.slice(0, p.length - 2).join(" ");
            if (p.length > 2) return p.slice(0, p.length - 1).join(" ");
            return p.join(" ");
        }
    }
    const formater = CalculArmee.formater.bind(CalculArmee);
    const sommeStat = CalculArmee.sommeStat.bind(CalculArmee);
    const sommeUnites = CalculArmee.sommeUnites.bind(CalculArmee);
    const tempsPonte = CalculArmee.tempsPonte.bind(CalculArmee);
    const consommation = CalculArmee.consommation.bind(CalculArmee);
    const vieTotale = CalculArmee.vieTotale.bind(CalculArmee);
    const statTotale = CalculArmee.statTotale.bind(CalculArmee);
    const dureeCourte = CalculArmee.dureeCourte.bind(CalculArmee);
    /* Duree facon Outiiil : "3015193A 197J" (annees de 365,2425 j, on garde au plus les 2 plus grosses unites) */
    function lireNiveaux(){ return FZ_NIVEAUX.lire(); }
    function pageArmee(){
        var rows = Array.prototype.slice.call(document.querySelectorAll(".simulateur tr[align=center]"), 0, 14);
        if (rows.length < 14 || document.getElementById("fz_statsArmee")) return;
        var tdc = [], dome = [], loge = [];
        rows.forEach(function(tr, i){
            var tds = Array.prototype.slice.call(tr.children);
            var sp = tr.querySelector("td:nth-child(3) span");
            tdc[i] = sp ? nombre(sp.textContent) : 0;
            var d = 0;
            tds.slice(3, tds.length - 2).forEach(function(td){ var v = nombre(td.textContent); if (v) d = v; });
            dome[i] = d;
            loge[i] = tds.length >= 2 ? nombre(tds[tds.length - 2].textContent) : 0;
        });
        /* 1. Total dans le titre */
        var h3 = document.querySelector("h3");
        if (h3 && !h3.getAttribute("data-fz-total")){
            h3.setAttribute("data-fz-total", "1");
            h3.appendChild(document.createTextNode(" (" + formater(sommeUnites(tdc) + sommeUnites(dome) + sommeUnites(loge)) + ")"));
        }
        /* 2. Lignes de stats */
        var plus = document.querySelector("#menuComptePlus a.boutonStatJoueur");
        var estPlus = plus && plus.textContent.trim() == "Stat";
        var texte = (document.querySelector(".simulateur") || document.body).textContent;
        var mD = texte.match(/D[ôo]me\s*\((\d+)\)/i), mL = texte.match(/Loge\s*\((\d+)\)/i);
        var nivDome = mD ? parseInt(mD[1], 10) : 0, nivLoge = mL ? parseInt(mL[1], 10) : 0;
        lireNiveaux().then(function(n){
            if (document.getElementById("fz_statsArmee")) return;
            var bouclier = n.rech[1] || 0, armes = n.rech[2] || 0, tdp = (n.constr[3] || 0) + (n.constr[4] || 0) + (n.rech[0] || 0);
            var dernier = rows[rows.length - 1];
            function ligne(html, cache){
                var tr = document.createElement("tr");
                tr.setAttribute("align", "center");
                tr.className = "fz_statsArmee";
                if (cache) tr.style.display = "none";
                tr.innerHTML = html;
                dernier.parentNode.insertBefore(tr, dernier.nextSibling);
                dernier = tr;
                return tr;
            }
            function bloc(titre, img, calcAB, calcHB){
                var ab = ligne("<td>" + titre + " (AB)</td>" + [0, 1, 2].map(function(l){ return "<td colspan=3>" + img + " " + formater(calcAB(l)) + "</td>"; }).join(""));
                var hb = ligne("<td>" + titre + " (HB)</td>" + [0, 1, 2].map(function(l){ return "<td colspan=3>" + img + " " + formater(calcHB(l)) + "</td>"; }).join(""), true);
                [ab, hb].forEach(function(tr){ tr.style.cursor = "pointer"; tr.addEventListener("click", function(){
                    ab.style.display = ab.style.display == "none" ? "" : "none";
                    hb.style.display = hb.style.display == "none" ? "" : "none";
                }); });
            }
            var arm = [tdc, dome, loge], niv = [0, nivDome, nivLoge];
            if (!estPlus){
                bloc("Vie", IMG_VIE, function(l){ return vieTotale(arm[l], bouclier, l, niv[l]); }, function(l){ return sommeStat(arm[l], VIE_UNITE); });
                bloc("Dégâts en Attaque", IMG_ATT_A, function(l){ return statTotale(arm[l], ATT_UNITE, armes); }, function(l){ return sommeStat(arm[l], ATT_UNITE); });
                bloc("Dégâts en Défense", IMG_DEF_A, function(l){ return statTotale(arm[l], DEF_UNITE, armes); }, function(l){ return sommeStat(arm[l], DEF_UNITE); });
                ligne("<td>Consommation Journalière</td>" + [0, 1, 2].map(function(l){ return "<td colspan=3>" + IMG_POMME + " " + formater(consommation(arm[l], l + 1)) + "</td>"; }).join(""));
            }
            var tous = tdc.map(function(v, i){ return v + dome[i] + loge[i]; });
            var tr = ligne("<td colspan=10>Temps <span style='font-weight:bold' title='Hall Of Fame'>HOF : " + dureeCourte(tempsPonte(tous, 0))
                + "</span>, Temps relatif : <span style='font-weight:bold'>" + dureeCourte(tempsPonte(tous, tdp)) + "</span></td>");
            tr.id = "fz_statsArmee";
            tr.removeAttribute("align");
        }).catch(function(e){ console.error("Chasseurs : stats armée", e); });

    }
    /* ---------------- Page Attaquer : Synchroniser / Sonder / Lanceur de Flood (reprise d'Outiiil) ----------------
    Page : ennemie.php?Attaquer=ID
    - Boutons Synchroniser et Sonder : attend la seconde 00 de l'arrivee (rapport de combat a la minute pile)
    - Heure de retour de l'armee (+ heure du RC arrondie a la minute)
    - Lanceur de Flood : methodes Standard / Optimisee / Uniforme / Degressive, antisonde, "Supp." (place le reste)
    Aucune dependance : pas besoin d'Outiiil ni de jQuery. Si Outiiil est actif sur la page, on ne fait rien. */
    class CalculFlood {
        static pad2(n){ return (n < 10 ? "0" : "") + n; }
        static dateCourte(d, secondes){
            return d.getDate() + " " + MOIS_FR[d.getMonth()] + " à " + pad2(d.getHours()) + "h" + pad2(d.getMinutes()) + (secondes ? "m" + pad2(d.getSeconds()) + "s" : "");
        }
        static dateRC(sec){   /* arrondi a la minute superieure, comme Outiiil */
            var d = new Date(Date.now() + sec * 1000 + 60000); d.setSeconds(0, 0); return dateCourte(d, false);
        }
        static dureeComplete(sec){
            sec = Math.floor(sec);
            if (!(sec > 0)) return "0 sec";
            var a = Math.floor(sec / 31556952); sec -= a * 31556952;
            var j = Math.floor(sec / 86400);    sec -= j * 86400;
            var h = Math.floor(sec / 3600);     sec -= h * 3600;
            var m = Math.floor(sec / 60);       sec -= m * 60;
            var p = [];
            if (a) p.push(a + "A"); if (j) p.push(j + "J"); if (h) p.push(h + "h"); if (m) p.push(m + "m"); if (sec) p.push(sec + "s");
            return p.join(" ");
        }
        static tempsTrajet(vitesseAttaque, a, b){
            var dist = Math.sqrt(Math.pow(a.x - b.x, 2) + Math.pow(a.y - b.y, 2));
            return Math.ceil(Math.pow(0.9, vitesseAttaque) * 637200 * (1 - Math.exp(-(dist / 350))));
        }
        static attenteSynchro(trajet){ return 60 - (new Date(Date.now() + trajet * 1000).getSeconds() % 60); }
        static attaqueAutorisee(attaquant, cible) {
            return attaquant >= Math.floor(cible / 3) + 1
                && attaquant <= cible * 2;
        }
        static simulerFlood(unites, tdcAtt, tdcCible, methode, attaques, tdcUniforme, reste, indSupp){
            var floods = [], d = {att: tdcAtt, cible: tdcCible, unite: sommeUnites(unites), reste: reste};
            function poser(prise, priseMax) { if (!attaqueAutorisee(d.att, d.cible)) { return false; } floods.push(prise); d.att += priseMax; d.cible -= priseMax; d.unite -= prise; d.reste--; return true; } /* antisonde (toujours presente pour garder l'ordre) */
            if (attaques[0]){
                var pm = Math.min(attaques[0], Math.floor(d.cible * 0.2));
                d.att += pm; d.cible -= pm; d.unite -= attaques[0]; d.reste--;
            }
            floods.push(attaques[0]);
            if (d.unite > 0){
                var prise, i, n;
                if (methode == 0){          /* standard : valeurs saisies */
                    for (i = 1; i < attaques.length; i++){
                        prise = Math.min(d.unite, attaques[i]);
                        poser(prise, Math.min(prise, Math.floor(d.cible * 0.2)));
                        if (d.unite <= 0 || d.reste == 0) break;
                    }
                }else if (methode == 1){    /* optimisee : -20% -20% -20% puis limite puis dernier */
                    while(d.att < Math.floor(d.cible * 1.4) && d.reste > 0){
                        prise = Math.min(d.unite, Math.floor(d.cible * 0.2));
                        if (!poser(prise, prise)) break;
                        if (d.unite <= 0) break;
                    }
                    if (d.unite > 0 && d.reste > 1){
                        var limite = Math.floor((d.cible * 2 - d.att) / 3) - 1;
                        limite = limite && d.unite >= limite ? limite : d.unite;
                        poser(limite, limite);
                    }
                    if (d.unite > 0 && d.reste > 0){
                        prise = Math.min(d.unite, Math.floor(d.cible * 0.2));
                        poser(prise, prise);
                    }
                }else if (methode == 2){    /* uniforme */
                    for (i = 0, n = d.reste; i < n; i++){
                        prise = Math.min(d.unite, tdcUniforme);
                        poser(prise, Math.min(prise, Math.floor(d.cible * 0.2)));
                        if (d.unite <= 0) break;
                    }
                }else if (methode == 3){    /* degressive */
                    for (i = 0, n = d.reste; i < n; i++){
                        prise = Math.min(d.unite, Math.floor(d.cible * 0.2));
                        poser(prise, prise);
                        if (d.unite <= 0) break;
                    }
                }
            }
            /* unites restantes placees sur l'attaque cochee */
            if (indSupp > 0 && d.unite > 0 && indSupp < floods.length) floods[indSupp] += d.unite;
            return floods;
        }
        static repartirFlood(unites, floods){
            var dispo = unites.slice(), rep = [];
            floods.forEach(function(f, i){
                var reste = f; rep[i] = [];
                for (var j = 0; j < 14; j++){
                    var t = (reste > 0 && dispo[j] > 0) ? Math.min(dispo[j], reste) : 0;
                    rep[i][j] = t; reste -= t; dispo[j] -= t;
                }
            });
            return rep;
        }
    }
    const pad2 = CalculFlood.pad2.bind(CalculFlood);
    const dateCourte = CalculFlood.dateCourte.bind(CalculFlood);
    const dateRC = CalculFlood.dateRC.bind(CalculFlood);
    const dureeComplete = CalculFlood.dureeComplete.bind(CalculFlood);
    const tempsTrajet = CalculFlood.tempsTrajet.bind(CalculFlood);
    const attenteSynchro = CalculFlood.attenteSynchro.bind(CalculFlood);
    const attaqueAutorisee = CalculFlood.attaqueAutorisee.bind(CalculFlood);
    const simulerFlood = CalculFlood.simulerFlood.bind(CalculFlood);
    const repartirFlood = CalculFlood.repartirFlood.bind(CalculFlood);
    /* --- Simulation de flood (fonctions pures, reprises d'Outiiil) ---
    unites : tableau de 14 quantites dans l'ordre interne (voir ORDRE_POST)
    attaques[0] = antisonde, puis les attaques saisies (utilisees seulement par la methode Standard) */
    /* --- Profils (position + terrain) --- */
    class ProfilsFourmizzz {
        static extraireProfil(html){
            var doc = new DOMParser().parseFromString(html, "text/html");
            var lien = doc.querySelector(".boite_membre a[href^='carte2.php?']") || doc.querySelector("a[href*='carte2.php']");
            var m = lien && lien.textContent.match(/x\s*=\s*(\d+)\D+?y\s*=\s*(\d+)/);
            if (!m && lien) m = (lien.getAttribute("href") || "").match(/x=(\d+)\D+?y=(\d+)/);
            if (!m) m = doc.body.textContent.match(/x\s*=\s*(\d+)\s*et\s*y\s*=\s*(\d+)/i);
            if (!m) m = html.match(/x\s*=\s*(\d+)\s*(?:et|&|&)\s*y\s*=\s*(\d+)/i);
            if (!m) return null;
            var tds = doc.querySelectorAll(".tableau_score tr");
            var tdTer = tds[1] && tds[1].querySelectorAll("td")[1];
            var com = doc.querySelector("a[href^='commerce.php?ID=']"), idm = com && com.getAttribute("href").match(/\d+/);
            return {x: parseInt(m[1], 10), y: parseInt(m[2], 10), terrain: tdTer ? nombre(tdTer.textContent) : 0, id: idm ? idm[0] : null};
        }
        static lireProfil(pseudo){
            return fetch(location.origin + "/Membre.php?Pseudo=" + encodeURIComponent(pseudo), {credentials: "same-origin"}).then(function(r){ return r.text(); }).then(function(html){
                if (html.indexOf("Aucun joueurs avec le pseudo") >= 0) throw "profil";
                var p = extraireProfil(html);
                if (!p) throw "profil";
                return p;
            });
        }
        static lireMaPosition(){
            var cle = "fz_chasseurs_moi";
            try{
                var c = JSON.parse(localStorage.getItem(cle));
                if (c && c.pseudo === MOI && typeof c.x == "number" && typeof c.y == "number") return Promise.resolve(c);
            }catch(e){}
            function sauver(p){
                var res = {pseudo: MOI, x: p.x, y: p.y};
                try{ localStorage.setItem(cle, JSON.stringify(res)); }catch(e){}
                return res;
            }
            return lireProfil(MOI).then(sauver).catch(function(){
                /* secours 1 : profil sans parametre, secours 2 : donnees d'Outiiil, secours 3 : saisie manuelle */
                return fetch(location.origin + "/Membre.php", {credentials: "same-origin"}).then(function(r){ return r.text(); }).then(function(h){
                    var p = extraireProfil(h);
                    if (!p) throw "profil";
                    return sauver(p);
                });
            }).catch(function(){
                try{
                    var o = JSON.parse(localStorage.getItem("outiiil_joueur"));
                    if (o && typeof o.x == "number" && typeof o.y == "number") return sauver(o);
                }catch(e){}
                var saisie = prompt("Chasseurs : position de votre compte introuvable.\nEntrez-la sous la forme x,y (ex : 120,345). Elle sera mémorisée.");
                var m = saisie && saisie.match(/(\d+)\D+(\d+)/);
                if (!m) throw "profil";
                return sauver({x: parseInt(m[1], 10), y: parseInt(m[2], 10)});
            });
        }
    }
    const extraireProfil = ProfilsFourmizzz.extraireProfil.bind(ProfilsFourmizzz);
    const lireProfil = ProfilsFourmizzz.lireProfil.bind(ProfilsFourmizzz);
    const lireMaPosition = ProfilsFourmizzz.lireMaPosition.bind(ProfilsFourmizzz);
    function pageAttaquer(){
        function erreur(msg){
            console.error("Chasseurs : page attaque -", msg);
            var d = document.createElement("div");
            d.style.cssText = "color:#a94442;background:#f2dede;font:12px Verdana,Tahoma,sans-serif;padding:4px 8px;margin:4px;text-align:center";
            d.textContent = "Chasseurs (flood) : " + msg;
            var c = document.getElementById("centre") || document.body;
            c.insertBefore(d, c.firstChild);
        }
        if (document.getElementById("o_btnSynchro") || document.getElementById("o_prepaFlood") || document.getElementById("fz_prepaFlood")){
            if (!document.getElementById("fz_prepaFlood")) erreur("Outiiil est actif sur cette page : désactivez-le pour utiliser le lanceur de ce script.");
            return;
        }
        var tab = document.getElementById("tabChoixArmee"), form = document.getElementById("formulaireChoixArmee");
        var champCible = document.querySelector("input[name=pseudoCible]");
        var btn = document.querySelector("input[name='ChoixArmee']");
        var simulateur = document.querySelector(".simulateur");
        var manque = [!tab && "#tabChoixArmee", !form && "#formulaireChoixArmee", !champCible && "pseudoCible", !btn && "bouton ChoixArmee", !simulateur && ".simulateur"].filter(Boolean);
        if (manque.length){ erreur("éléments introuvables : " + manque.join(", ")); return; }
        var pseudoCible = champCible.value;
        var champUnite = function(i){ return document.getElementById("unite" + i); };
        /* armee dans l'ordre interne */
        function lireArmee(){
            return ORDRE_POST.map(function(p){ var el = champUnite(p); return el ? nombre(el.value) : 0; });
        }
        var armee = lireArmee();
        /* nombre d'attaques encore possibles (vitesse d'attaque + 1 - attaques deja en route) */
        var enRoute = (document.getElementById("centre") || document.body).textContent.split(/- Vous allez attaquer|- Des renforts arrivent/g).length;
        Promise.all([
            lireNiveaux().catch(function(){ return {rech: []}; }),
            lireMaPosition().catch(function(){ throw "position de votre compte introuvable (profil)"; }),
            lireProfil(pseudoCible).catch(function(){ throw "profil de la cible introuvable (" + pseudoCible + ")"; })
        ]).then(function(r){
            if (document.getElementById("o_prepaFlood") || document.getElementById("o_btnSynchro") || document.getElementById("fz_prepaFlood")){
                erreur("Outiiil est actif sur cette page : désactivez-le pour utiliser le lanceur de ce script.");
                return;
            }
            construireAttaque(r[0].rech[6] || 0, r[1], r[2], pseudoCible, armee, lireArmee, champUnite, btn, form, simulateur, enRoute);
        }).catch(function(e){ erreur(typeof e == "string" ? e : "erreur " + (e && e.message || e)); });
    }
    function construireAttaque(va, moi, cible, pseudoCible, armee, lireArmee, champUnite, btn, form, simulateur, enRoute){
        var nbAttaque = va + 2 - enRoute;                      // nombre d'etapes possibles + 1 (rang 0 = antisonde)
        var trajet = tempsTrajet(va, moi, cible);
        var mienTdc = nombre((document.getElementById("quantite_tdc") || {}).textContent);
        var idCible = (location.search.match(/Attaquer=(\d+)/) || [])[1] || cible.id;
        var methodeInit = METHODE_FLOOD_DEFAUT;
        /* ---- styles ---- */
        var st = document.createElement("style");
        st.textContent = "#fz_btnSynchro,#fz_btnLancer{display:inline-block}#fz_btnLancer{float:right}"
            + ".fz_btn{cursor:pointer;font-size:1.1em;padding:6px 20px;border:0;transition:box-shadow .5s ease-in-out}.fz_btn:hover{box-shadow:none}"
            + ".fz_ok{color:#3c763d;background:#dff0d8}.fz_ko{color:#a94442;background:#f2dede}.fz_info{color:#31708f;background:#d9edf7}"
            + "#fz_synchro{margin-top:10px}#fz_sonder{margin-left:10px}"
            + "#fz_simulationFlood{width:100%;border-collapse:collapse}#fz_simulationFlood tr{height:22px}#fz_simulationFlood input,#fz_simulationFlood select{max-width:100%;box-sizing:border-box}"
            + "#fz_simulationFlood input[type=number]{width:100%;min-width:0}.fz_lien{text-decoration:underline;cursor:pointer}"
            + "#fz_simulationFlood tr.fz_vert td{color:green!important}#fz_simulationFlood tr.fz_rouge td{color:#c5130f!important}"
            + "#fz_msgFlood{font-size:.9em;color:#a94442;min-height:1em}";
        document.head.appendChild(st);
        /* ---- Synchroniser / Sonder + heure de retour ---- */
        var parent = btn.parentNode;
        if (parent && /^(P|CENTER|DIV)$/.test(parent.tagName) && parent !== form && parent.querySelectorAll("input[type=text],textarea,select").length == 0){
            while(parent.firstChild) parent.parentNode.insertBefore(parent.firstChild, parent);   // equivalent de jQuery unwrap
            parent.parentNode.removeChild(parent);
        }
        var wrapLancer = document.createElement("div");
        wrapLancer.id = "fz_btnLancer";
        btn.parentNode.insertBefore(wrapLancer, btn);
        wrapLancer.appendChild(btn);
        var wrapSynchro = document.createElement("div");
        wrapSynchro.id = "fz_btnSynchro";
        wrapSynchro.innerHTML = '<button id="fz_synchro" type="button" class="fz_btn fz_info">Synchroniser</button><button id="fz_sonder" type="button" class="fz_btn fz_ko">Sonder</button>';
        wrapLancer.parentNode.insertBefore(wrapSynchro, wrapLancer);
        var retour = document.createElement("p");
        retour.className = "centre reduce ligne_paire";
        retour.style.textAlign = "center";
        retour.innerHTML = 'Votre armée rentrera le <span id="fz_retourArmee" class="gras" style="font-weight:bold"></span> (RC : <span id="fz_retourArmeeRC" class="gras" style="font-weight:bold"></span>).';
        wrapLancer.parentNode.insertBefore(retour, wrapLancer.nextSibling);
        function majRetour(){
            document.getElementById("fz_retourArmee").textContent = dateCourte(new Date(Date.now() + trajet * 1000), true);
            document.getElementById("fz_retourArmeeRC").textContent = dateRC(trajet);
        }
        majRetour(); setInterval(majRetour, 1000);
        var synchroEnCours = false;
        function lancerSynchro(attente){
            if (synchroEnCours) return;
            synchroEnCours = true;
            var fs = form.querySelectorAll("fieldset")[1] || form;
            var p = document.createElement("p");
            p.style.textAlign = "center";
            p.innerHTML = "Synchronisation en cours, veuillez attendre : <span id='fz_decSync'></span>.";
            fs.appendChild(p);
            var reste = attente;
            (function tick(){
                document.getElementById("fz_decSync").textContent = dureeComplete(reste);
                if (reste-- > 0) setTimeout(tick, 1000);
            })();
            setTimeout(function(){ btn.click(); }, attente * 1000);
        }
        document.getElementById("fz_synchro").addEventListener("click", function(e){
            e.preventDefault();
            lancerSynchro(attenteSynchro(trajet));
        });
        document.getElementById("fz_sonder").addEventListener("click", function(e){
            e.preventDefault();
            var premiere = true, lieu = document.getElementById("lieu");
            if (lieu) lieu.value = 3;
            for (var i = 1; i < 15; i++){
                var el = champUnite(i);
                if (el){ el.value = premiere ? UNITE_SONDE : 0; premiere = false; }
            }
            lancerSynchro(attenteSynchro(trajet));
        });
        /* ---- Lanceur de Flood ---- */
        var opts = NOMS_METHODE.map(function(n, i){ return "<option value='" + i + "'" + (i == methodeInit ? " selected" : "") + ">" + n + "</option>"; }).join("");
        var fs = document.createElement("fieldset");
        fs.id = "fz_prepaFlood";
        fs.style.textAlign = "center";
        fs.innerHTML = "<legend><span class='titre'>Lanceur de Flood</span></legend>"
            + "<table id='fz_simulationFlood' cellspacing=0>"
            + "<tr class='gras' style='font-weight:bold'><td>Etape</td><td>Troupes</td><td>Supp.*</td><td>Mon Terrain</td><td id='fz_nomCible'></td></tr>"
            + "<tr><td><select id='fz_methodeFlood'>" + opts + "</select></td><td colspan='2'></td>"
            +   "<td><input type='number' min='0' step='1' inputmode='numeric' id='fz_floodTDCA' value='" + mienTdc + "'/></td>"
            +   "<td><input type='number' min='0' step='1' inputmode='numeric' id='fz_floodTDCB' value='" + cible.terrain + "'/></td></tr>"
            + "<tr><td>Antisonde (<span id='fz_pourcent0'>0</span>%)</td><td><input type='number' min='0' step='1' inputmode='numeric' id='fz_floodAntiSonde' value='0'/></td><td></td>"
            +   "<td id='fz_a0'>" + formater(mienTdc) + "</td><td id='fz_b0'>" + formater(cible.terrain) + "</td></tr>"
            + "<tr class='gras reduce'><td colspan='3'></td><td><span id='fz_supprimeAttaque' class='fz_lien'>Supprimer une attaque</span></td><td><span id='fz_ajouteAttaque' class='fz_lien'>Ajouter une attaque</span></td></tr>"
            + "</table>"
            + "<button id='fz_lanceFlood' type='button' class='fz_btn fz_ok' style='margin-top:15px'>Flooder</button>"
            + "<p class='reduce' style='text-align:left;font-size:.9em'>* : place les unités restantes sur l'attaque selectionnée.</p>"
            + "<div id='fz_msgFlood'></div>";
        simulateur.appendChild(fs);
        document.getElementById("fz_nomCible").textContent = pseudoCible + " (" + dureeComplete(trajet) + ")";
        var table = document.getElementById("fz_simulationFlood");
        function nbLignesAttaque(){ return table.querySelectorAll("input[id^='fz_attaque']").length; }
        function zebre(){
            Array.prototype.forEach.call(table.rows, function(tr, i){ tr.classList.toggle("ligne_paire", i % 2 === 0); });
        }
        function avertir(txt){
            var m = document.getElementById("fz_msgFlood");
            m.textContent = txt;
            setTimeout(function(){ if (m.textContent === txt) m.textContent = ""; }, 3500);
        }
        function val(id){ var el = document.getElementById(id); return el ? Math.max(0, nombre(el.value)) : 0; }
        function methode(){ return document.getElementById("fz_methodeFlood").value; }
        var etat = {floods: [], rep: []};
        function ajouterAttaque(sansSimulation){
            var n = nbLignesAttaque() + 1;
            if (n >= nbAttaque){ avertir("Votre vitesse d'attaque ne vous permet pas d'envoyer plus d'attaques"); return false; }
            var tr = table.insertRow(table.rows.length - 1);
            tr.innerHTML = "<td>Attaque " + n + " (<span id='fz_pourcent" + n + "'>0</span>%)</td>"
                + "<td><input type='number' min='0' step='1' inputmode='numeric' value='0' id='fz_attaque" + n + "'/></td>"
                + "<td><input type='checkbox' id='fz_suppAttaque" + n + "' name='fz_suppAttaque'/></td>"
                + "<td>" + formater(mienTdc) + "</td><td>" + formater(cible.terrain) + "</td>";
            zebre();
            document.getElementById("fz_attaque" + n).addEventListener("input", function(){ preparer(true); });
            document.getElementById("fz_suppAttaque" + n).addEventListener("change", function(e){
                Array.prototype.forEach.call(table.querySelectorAll("input[name='fz_suppAttaque']"), function(c){ if (c !== e.currentTarget) c.checked = false; });
                preparer(false);
            });
            if (sansSimulation !== true && (methode() == "2" || methode() == "3")) preparer(false);
            return true;
        }
        function supprimerAttaque(){
            var n = nbLignesAttaque();
            if (n == 0){ avertir("Vous ne pouvez plus supprimer d'attaque"); return; }
            table.deleteRow(n + 2);   // lignes : titre, methode, antisonde, attaques..., liens
            zebre();
        }
        function preparer(recup){
            var tdcAtt = val("fz_floodTDCA"), tdcCible = val("fz_floodTDCB");
            if (!attaqueAutorisee(tdcAtt, tdcCible)) { etat.floods = []; etat.rep = []; avertir("Cible hors de portée"); return; } var m = methode(), attaques = [val("fz_floodAntiSonde")];
            if (recup || m == "0"){
                for (var i = 1; i < nbAttaque; i++) if (document.getElementById("fz_attaque" + i)) attaques.push(val("fz_attaque" + i));
            }
            var coche = table.querySelector("input[name='fz_suppAttaque']:checked");
            var indSupp = coche ? parseInt(coche.id.replace("fz_suppAttaque", ""), 10) : -1;
            var uniforme = val("fz_attaque1");
            var reste = (m == "2" || m == "3") ? Math.min(nbLignesAttaque(), nbAttaque) : nbAttaque;
            armee = lireArmee();
            var sim = simulerFlood(armee, tdcAtt, tdcCible, m, attaques, uniforme, reste, indSupp);
            etat.floods = sim; etat.rep = repartirFlood(armee, sim);
            /* antisonde */
            var priseMax = Math.floor(tdcCible * 0.2), pct = 0;
            if (sim[0]){
                priseMax = Math.min(sim[0], priseMax);
                pct = Math.round(priseMax * 100 / tdcCible);
                tdcAtt += priseMax; tdcCible -= priseMax;
            }
            document.getElementById("fz_pourcent0").textContent = pct;
            document.getElementById("fz_a0").textContent = formater(tdcAtt);
            document.getElementById("fz_b0").textContent = formater(tdcCible);
            /* attaques */
            for (var k = 1; k < sim.length; k++){
                if (!document.getElementById("fz_attaque" + k) && !ajouterAttaque(true)) break;
                document.getElementById("fz_attaque" + k).value = sim[k];
                pct = 0;
                if (attaqueAutorisee(tdcAtt, tdcCible)) {
                    priseMax = Math.min(sim[k], Math.floor(tdcCible * 0.2));
                    pct = Math.round(priseMax * 100 / tdcCible);
                    tdcAtt += priseMax; tdcCible -= priseMax;
                }
                document.getElementById("fz_pourcent" + k).textContent = pct;
                var tr = table.rows[k + 2];
                tr.cells[3].textContent = formater(tdcAtt);
                tr.cells[4].textContent = formater(tdcCible);
            }
            while(nbLignesAttaque() > Math.max(0, sim.length - 1)) supprimerAttaque();
        }
        for (var i = 1; i < Math.min(4, nbAttaque); i++) ajouterAttaque();
        if (methodeInit != 0) preparer(false);
        document.getElementById("fz_methodeFlood").addEventListener("change", function(e){
            preparer(false);
            var cache = e.currentTarget.value == "1" ? "none" : "";
            document.getElementById("fz_ajouteAttaque").style.display = cache;
            document.getElementById("fz_supprimeAttaque").style.display = cache;
        });
        if (methodeInit == 1){
            document.getElementById("fz_ajouteAttaque").style.display = "none";
            document.getElementById("fz_supprimeAttaque").style.display = "none";
        }
        ["fz_floodTDCA", "fz_floodTDCB", "fz_floodAntiSonde"].forEach(function(id){
            document.getElementById(id).addEventListener("input", function(){ preparer(false); });
        });
        document.getElementById("fz_ajouteAttaque").addEventListener("click", function(){ ajouterAttaque(); });
        document.getElementById("fz_supprimeAttaque").addEventListener("click", supprimerAttaque);
        /* ---- envoi du flood ---- */
        var enCours = false;
        document.getElementById("fz_lanceFlood").addEventListener("click", function(){
            if (enCours) return;
            preparer(true);
            if (!etat.floods.length){ avertir("Cible hors de portée : impossible de lancer le flood"); return; }
            enCours = true;
            var jetons = document.querySelectorAll("#t"), jeton = jetons[jetons.length - 1];
            function envoyer(i){
                if (i >= etat.floods.length){ location.reload(); return; }
                if (!etat.floods[i]){ envoyer(i + 1); return; }
                var p = new URLSearchParams();
                if (jeton) p.set(jeton.getAttribute("name"), jeton.getAttribute("value"));
                p.set("ChoixArmee", "1");
                p.set("lieu", "1");
                p.set("pseudoCible", pseudoCible);
                ORDRE_POST.forEach(function(post, j){ p.set("unite" + post, etat.rep[i][j]); });
                fetch(location.origin + "/ennemie.php?Attaquer=" + idCible, {
                    method: "POST", credentials: "same-origin",
                    headers: {"Content-Type": "application/x-www-form-urlencoded"}, body: p.toString()
                }).then(function(r){ return r.text(); }).then(function(html){
                    var doc = new DOMParser().parseFromString(html, "text/html"), cs = doc.querySelectorAll("center");
                    var ok = cs.length && cs[cs.length - 1].textContent.indexOf("Vos troupes sont en marche") >= 0;
                    table.rows[i + 2].classList.add(ok ? "fz_vert" : "fz_rouge");
                }).catch(function(){
                    table.rows[i + 2].classList.add("fz_rouge");
                }).then(function(){ setTimeout(function(){ envoyer(i + 1); }, 1000); });
            }
            envoyer(0);
        });
    }
    /* ---------------- fin page Attaquer ---------------- */
    if (/\/armee\.php$/i.test(location.pathname)){ pageArmee(); return; }
    if (/\/ennemie\.php$/i.test(location.pathname) && /Attaquer|annuler/.test(location.search)){ pageAttaquer(); return; }
    /* Page Membres uniquement */
    if (location.pathname !== "/alliance.php" || location.search.indexOf("Membres") < 0) return;
    function actif (){ return TOUJOURS || location.hash === "#chasseurs"; }
    var donnees = null, tColor = null;
    /* ---------------- Epees bleues / rouges (reprise d'Outiiil) ----------------
    Rouge (colonne apres le terrain)  : je peux attaquer ce joueur (terrain entre 50% et 300% du mien)
    Bleue (colonne avant le terrain)  : ce joueur peut m'attaquer
    Sans effet si compte Plus (le jeu les affiche deja) ou si la case contient deja une icone. */
    var IMG_ATT = "<img src='images/icone/icone_degat_attaque.gif' alt='Dégâts en attaque :' title='Dégâts en attaque :' height='18' style='vertical-align:middle'>";
    var IMG_DEF = "<img src='images/icone/icone_degat_defense.gif' alt='Dégâts en défense :' title='Dégâts en défense :' height='18' style='vertical-align:middle'>";
    function nombre(t){ return parseInt(String(t).replace(/\D/g, ""), 10) || 0; }
    function ajouterEpees(){
        var table = document.getElementById("tabMembresAlliance");
        var tdc = document.getElementById("quantite_tdc");
        if (!table || !tdc) return;
        var cp = document.querySelector("#menuComptePlus a.boutonStatJoueur");
        if (cp && cp.textContent.trim() == "Stat") return;
        var mien = nombre(tdc.textContent);
        if (!mien) return;
        Array.prototype.forEach.call(table.querySelectorAll("tr"), function(tr){
            if (tr.getAttribute("data-fz-epees")) return;
            var a = tr.querySelector("a[href^='Membre.php?Pseudo=']");
            if (!a) return;
            var tdPseudo = a.closest("td");
            if (!tdPseudo) return;
            var i = tdPseudo.cellIndex;
            var tdDef = tr.cells[i + 1], tdTer = tr.cells[i + 2], tdAtt = tr.cells[i + 3];
            if (!tdDef || !tdTer || !tdAtt) return;
            tr.setAttribute("data-fz-epees", "1");
            if (a.textContent.trim().toLowerCase() == MOI.toLowerCase()) return;
            var t = nombre(tdTer.textContent);
            if (!t) return;
            if (t >= mien * 0.5 + 1 && t <= mien * 3 - 1 && !tdAtt.querySelector("img")) tdAtt.innerHTML = IMG_ATT;
            if (t * 0.5 + 1 <= mien && t * 3 - 1 >= mien && !tdDef.querySelector("img")) tdDef.innerHTML = IMG_DEF;
        });
    }
    /* ---------------- fin epees ---------------- */
    function lireSujet(){
        var corps = "xajax=callGetTopic&xajaxargs%5B%5D=" + encodeURIComponent(ID_SUJET) + "&xajaxr=" + Date.now();
        return fetch(location.origin + "/alliance.php?forum_menu", {
            method: "POST", credentials: "same-origin",
            headers: {"Content-Type": "application/x-www-form-urlencoded"},
            body: corps
        }).then(function(r){ return r.text(); }).then(function(brut){
            var html = brut;
            try{
                var xml = new DOMParser().parseFromString(brut, "text/xml");
                var cmds = xml.getElementsByTagName("cmd");
                if (cmds.length){
                    html = "";
                    for (var i = 0; i < cmds.length; i++) html += cmds[i].textContent;
                }
            }catch(e){}
            if (html.indexOf("Vous n'avez pas accès à ce forum.") >= 0) throw "acces";
            var doc = new DOMParser().parseFromString(html, "text/html");
            var msgs = Array.prototype.slice.call(doc.querySelectorAll(".messageForum")).reverse();
            for (var k = 0; k < msgs.length; k++){
                var c = msgs[k].cloneNode(true);
                Array.prototype.forEach.call(c.querySelectorAll("br"), function(b){ b.replaceWith("\n"); });
                Array.prototype.forEach.call(c.querySelectorAll("p,div,li"), function(b){ b.append("\n"); });
                var r = analyser(c.textContent);
                if (r.file.length + r.retours.length > 0) return r;
            }
            throw "vide";
        });
    }
    /* ---- Téléphone : masque les colonnes Rang, Technologie et Fourmilière et resserre le tableau ---- */
    function adapterTableauMobile(table){
        if (!document.getElementById("fz_styleMobileChasseurs")){
            var st = document.createElement("style");
            st.id = "fz_styleMobileChasseurs";
            st.textContent = "@media (max-width:700px){"
                + "#tabMembresAlliance .fz_cacheMobile{display:none!important}"
                + "#tabMembresAlliance{width:100%!important;max-width:100%;table-layout:auto}"
                + "#tabMembresAlliance th,#tabMembresAlliance td{padding:2px 3px!important;font-size:12px!important}"
                + "#fz_multifloodChasseurs{min-width:0;max-width:100%;box-sizing:border-box}"
                + "}";
            document.head.appendChild(st);
        }
        var lignes = Array.prototype.slice.call(table.rows);
        var debut = function(tr){
            var pos = [], x = 0;
            Array.prototype.forEach.call(tr.cells, function(c){ pos.push(x); x += c.colSpan || 1; });
            return pos;
        };
        var entete = lignes.filter(function(tr){ return tr.querySelector("th"); })[0];
        if (!entete) return;
        var cibles = [], posEntete = debut(entete);
        Array.prototype.forEach.call(entete.cells, function(c, i){
            var t = c.textContent.trim().toLowerCase();
            if (t.indexOf("rang") === 0 || t.indexOf("technologie") === 0 || t.indexOf("fourmili") === 0) cibles.push(posEntete[i]);
        });
        if (!cibles.length) return;
        var largeur = posEntete.length ? posEntete[posEntete.length - 1] + (entete.cells[entete.cells.length - 1].colSpan || 1) : 0;
        lignes.forEach(function(tr){
            var pos = debut(tr);
            var total = tr.cells.length ? pos[pos.length - 1] + (tr.cells[tr.cells.length - 1].colSpan || 1) : 0;
            var a = tr.querySelector("a[href^='Membre.php?Pseudo=']");
            var tdPseudo = a && a.closest("td");
            Array.prototype.forEach.call(tr.cells, function(c, i){
                var cache = total === largeur
                    ? cibles.indexOf(pos[i]) >= 0
                    : !!tdPseudo && (i === tdPseudo.cellIndex - 1 || i === tdPseudo.cellIndex + 4 || i === tdPseudo.cellIndex + 5);   // repli : rang, pseudo, défense, terrain, attaque, technologie, fourmilière
                c.classList.toggle("fz_cacheMobile", cache);
            });
        });
    }

    function colorier(){
        if (!donnees || !actif ()) return;
        var table = document.getElementById("tabMembresAlliance");
        if (!table) return;
        adapterTableauMobile(table);
        var c = classer(donnees, MOI);
        Array.prototype.forEach.call(table.querySelectorAll("tr"), function(tr){
            var a = tr.querySelector("a[href^='Membre.php?Pseudo=']");
            if (!a) return;
            var p = a.textContent.trim().toLowerCase();
            var cellulePseudo = a.closest("td");
            if (cellulePseudo) {
                var etiquette = cellulePseudo.querySelector(".fz_rangChasseurs");
                var numero = c.rangs[p];
                if (numero) {
                    if (!etiquette) {
                        etiquette = document.createElement("span");
                        etiquette.className = "fz_rangChasseurs";
                        cellulePseudo.insertBefore(etiquette, a);
                    }
                    var libelle = "[" + numero + "] ";
                    if (etiquette.textContent !== libelle) etiquette.textContent = libelle;
                } else if (etiquette) {
                    etiquette.remove();
                }
            }
            var couleur = c.rouge[p] ? COULEUR_ROUGE : (c.vert[p] ? COULEUR_VERT : "");
            Array.prototype.forEach.call(tr.children, function(td){
                if (couleur) {
                    if (td.style.getPropertyValue("background-color") !== couleur || td.style.getPropertyPriority("background-color") !== "important") td.style.setProperty("background-color", couleur, "important");
                } else if (td.style.getPropertyValue("background-color")) {
                    td.style.removeProperty("background-color");
                }
            });
            var titre = c.rouge[p] ? "Rentré de chasse" : (c.vert[p] ? "Retour avant le mien" : "");
            if (tr.title !== titre) tr.title = titre;
        });
        if (!document.getElementById("fz_legendeChasseurs")){
            var d = document.createElement("div");
            d.id = "fz_legendeChasseurs";
            d.style.cssText = "font:12px/1.3 Verdana,Tahoma,sans-serif;font-weight:normal;text-align:left;margin:4px 0;display:flex;flex-wrap:wrap;gap:4px;justify-content:flex-start;max-width:100%;";
            var S = "font:15px/1.3 Verdana,Tahoma,sans-serif;padding:2px 6px;border-radius:8px;";
            d.innerHTML = '<span style="background:' + COULEUR_ROUGE + ';' + S + '">Rentré de chasse</span>'
                + '<span style="background:' + COULEUR_VERT + ';' + S + '">Retour avant le mien</span>';
            var titreMembres = Array.prototype.find.call(document.querySelectorAll(".simulateur h2"), function(h){ return h.textContent.trim().indexOf("Les membres de l") === 0; });
            if (titreMembres) titreMembres.insertAdjacentElement("afterend", d);
            else table.parentNode.insertBefore(d, table);
        }
        construireMultifloodChasseurs(donnees);
    }

    /* ==================== DEBUT BLOC MULTIFLOOD CHASSEURS (EXTRACTION FACILE) ==================== */
    function extraireMembresTableauMultiflood() {
        var map = {};
        var table = document.getElementById("tabMembresAlliance");
        if (!table) return map;
        Array.prototype.forEach.call(table.querySelectorAll("tr"), function (tr) {
            var a = tr.querySelector("a[href^='Membre.php?Pseudo=']");
            if (!a) return;
            var pseudo = a.textContent.trim();
            var cle = pseudo.toLowerCase();
            var tdPseudo = a.closest("td");
            var idx = tdPseudo ? tdPseudo.cellIndex : -1;
            var tdTer = (idx >= 0 && tr.cells[idx + 2]) ? tr.cells[idx + 2] : null;
            var lienAtt = tr.querySelector("a[href*='Attaquer=']");
            var idAtt = lienAtt ? (lienAtt.getAttribute("href").match(/Attaquer=(\d+)/) || [])[1] : null;
            var terVal = tdTer ? nombre(tdTer.textContent) : 0;
            map[cle] = {
                pseudo: pseudo,
                cle: cle,
                terrain: terVal,
                idAttaque: idAtt || null
            };
        });
        return map;
    }

    function simulerPriseMultiflood(tdcAtt, tdcCible, methode) {
        if (!attaqueAutorisee(tdcAtt, tdcCible)) return { ok: false, prise: 0, newAtt: tdcAtt, newCible: tdcCible };
        var priseMax = Math.floor(tdcCible * 0.2);
        var prise = (methode == 2) ? Math.min(priseMax, Math.max(0, Math.floor(priseMax * 0.5))) : priseMax;
        return {
            ok: true,
            prise: prise,
            newAtt: tdcAtt + prise,
            newCible: Math.max(0, tdcCible - prise)
        };
    }

    function evaluerSequenceMultiflood(ciblesSelectionnees, tdcDepart, methode) {
        var ordonnees = ciblesSelectionnees.slice().sort(function (a, b) {
            return a.trajetSec - b.trajetSec;
        });
        var curAtt = tdcDepart;
        var etats = {};
        var precedent = null;

        ordonnees.forEach(function (c) {
            var enPortee = attaqueAutorisee(curAtt, c.terrain);
            if (!enPortee) {
                etats[c.cle] = {
                    valide: false,
                    raison: precedent
                        ? ("Plus à portée après " + precedent + " (mon TdC : " + formater(curAtt) + " / cible : " + formater(c.terrain) + ")")
                        : ("Hors de portée (mon TdC : " + formater(curAtt) + " / cible : " + formater(c.terrain) + ")")
                };
                return;
            }
            var sim = simulerPriseMultiflood(curAtt, c.terrain, methode);
            etats[c.cle] = {
                valide: true,
                raison: "À portée (TdC estimé après : " + formater(sim.newAtt) + ")",
                tdcApres: sim.newAtt
            };
            curAtt = sim.newAtt;
            precedent = c.pseudo;
        });

        return { etats: etats, ordonnees: ordonnees };
    }

    function lireVitesseAttaqueMultiflood() {
        var cleCache = "fz_chasseurs_va";
        try {
            var c = JSON.parse(localStorage.getItem(cleCache));
            if (c && Date.now() - c.t < 600000 && typeof c.va == "number") return Promise.resolve(c.va);
        } catch (e) {}

        function extraireVA(html) {
            var doc = new DOMParser().parseFromString(html, "text/html");
            var lignes = doc.querySelectorAll(".ligneAmelioration");
            for (var i = 0; i < lignes.length; i++) {
                var txt = (lignes[i].textContent || "").toLowerCase();
                if (txt.indexOf("vitesse d'attaque") >= 0 || txt.indexOf("vitesse d’attaque") >= 0 || txt.indexOf("vitesse attaque") >= 0) {
                    var nivEl = lignes[i].querySelector(".niveau_amelioration");
                    var m = nivEl && nivEl.textContent.match(/(\d+)/);
                    if (m) return parseInt(m[1], 10);
                    var m2 = lignes[i].textContent.match(/niveau\s*(\d+)/i);
                    if (m2) return parseInt(m2[1], 10);
                }
            }
            return null;
        }

        function sauverVA(va) {
            try { localStorage.setItem(cleCache, JSON.stringify({ t: Date.now(), va: va })); } catch (e) {}
            return va;
        }

        return lireNiveaux().then(function (niv) {
            if (niv && niv.rech && typeof niv.rech[6] == "number" && niv.rech[6] > 0) {
                return sauverVA(niv.rech[6]);
            }
            return fetch(location.origin + "/laboratoire.php", { credentials: "same-origin" })
                .then(function (r) { return r.text(); })
                .then(function (html) {
                    var vaLab = extraireVA(html);
                    if (typeof vaLab == "number") return sauverVA(vaLab);
                    return fetch(location.origin + "/construction.php", { credentials: "same-origin" })
                        .then(function (r2) { return r2.text(); })
                        .then(function (html2) {
                            var vaCon = extraireVA(html2);
                            if (typeof vaCon == "number") return sauverVA(vaCon);
                            return (niv && niv.rech && niv.rech[6]) || 0;
                        });
                });
        }).catch(function () { return 0; });
    }

    // <optim-verts>
    // Vagues envoyées sur une cible, comme à l'envoi réel.
    // res = { max : vagues max sur cette cible, troupes : troupes restantes (Infinity si inconnues) }
    function simulerVaguesCible(curA, curB, methode, nbMax, troupes) {
        var n = 0, pris = 0, conso = 0, rest = troupes;
        var vague = function (envoye, gain) {
            n++; pris += gain; conso += envoye;
            curA += gain; curB = Math.max(0, curB - gain);
            if (isFinite(rest)) rest -= envoye;
        };
        if (methode == 1) {
            while (curA < Math.floor(curB * 1.4) && n < nbMax && rest > 0 && attaqueAutorisee(curA, curB)) {
                var p = Math.min(rest, Math.floor(curB * 0.2));
                if (p <= 0) break;
                vague(p, p);
            }
            if (rest > 0 && n < nbMax - 1 && attaqueAutorisee(curA, curB)) {
                var limite = Math.floor((curB * 2 - curA) / 3) - 1;
                var pLim = Math.min(rest, (limite > 0 && rest >= limite) ? limite : rest);
                var gain = Math.min(pLim, Math.floor(curB * 0.2));
                if (pLim > 0 && gain > 0) vague(isFinite(pLim) ? pLim : gain, gain);
            }
            if (rest > 0 && n < nbMax && attaqueAutorisee(curA, curB)) {
                var dernier = Math.min(rest, Math.floor(curB * 0.2));
                if (dernier > 0) vague(dernier, dernier);
            }
        } else if (methode == 2 && isFinite(rest)) {
            var part = Math.max(1, Math.floor(rest / nbMax));
            while (n < nbMax && rest > 0 && attaqueAutorisee(curA, curB)) {
                var pv = Math.min(rest, part, Math.floor(curB * 0.2));
                if (pv <= 0) break;
                vague(pv, pv);
            }
        } else if (methode == 2) {
            while (n < nbMax && attaqueAutorisee(curA, curB)) {
                var sim = simulerPriseMultiflood(curA, curB, methode);
                if (!sim.ok || sim.prise <= 0) break;
                vague(sim.prise, sim.prise);
            }
        } else {
            while (n < nbMax && rest > 0 && attaqueAutorisee(curA, curB)) {
                var pm = Math.min(rest, Math.floor(curB * 0.2));
                if (pm <= 0) break;
                vague(pm, pm);
            }
        }
        return { n: n, pris: pris, conso: conso, tdcApres: curA };
    }

    // Simule l'envoi de la sélection dans l'ordre d'arrivée.
    // res = { max : vagues max par cible, budget : vagues restantes au total, troupes : troupes disponibles }
    function bilanRouges(selection, tdcDepart, methode, res) {
        var cur = tdcDepart, total = 0, par = {}, vagues = {}, tous = {};
        var budget = res.budget, troupes = res.troupes;
        selection.slice().sort(function (a, b) { return a.trajetSec - b.trajetSec; }).forEach(function (c) {
            var r = simulerVaguesCible(cur, c.terrain, methode, Math.max(0, Math.min(res.max, budget)), troupes);
            cur = r.tdcApres;
            if (isFinite(budget)) budget -= r.n;
            if (isFinite(troupes)) troupes -= r.conso;
            tous[c.cle] = r.n;
            if (c.type === "rouge") { total += r.pris; par[c.cle] = r.pris; vagues[c.cle] = r.n; }
        });
        return { total: total, par: par, vagues: vagues, tous: tous };
    }

    // Message si les troupes ou la limite de vagues empêchent d'envoyer toutes les attaques
    function alerteRessources(selection, tdc, methode, res) {
        var reel = bilanRouges(selection, tdc, methode, res);
        var noms = function (liste) { return liste.map(function (c) { return c.pseudo; }).join(", "); };
        var textes = [];
        if (isFinite(res.troupes)) {
            var illimite = bilanRouges(selection, tdc, methode, { max: res.max, budget: res.budget, troupes: Infinity });
            var manque = selection.filter(function (c) { return reel.tous[c.cle] < illimite.tous[c.cle]; });
            if (manque.length) textes.push("⚠ Troupes insuffisantes (" + formater(res.troupes) + " disponibles) : toutes les attaques ne seront pas envoyées — " + noms(manque) + ".");
        }
        if (isFinite(res.budget)) {
            var sansLimite = bilanRouges(selection, tdc, methode, { max: res.max, budget: Infinity, troupes: res.troupes });
            var coupe = selection.filter(function (c) { return reel.tous[c.cle] < sansLimite.tous[c.cle]; });
            if (coupe.length) textes.push("⚠ Limite de vagues atteinte (" + res.budget + " au total) : toutes les attaques ne seront pas envoyées — " + noms(coupe) + ".");
        }
        return textes;
    }

    // Décoche les verts qui feraient perdre (annuler ou réduire) de la prise sur un rouge,
    // en retirant le moins de verts possible. Les cases modifiées à la main (touche) ne changent jamais.
    function optimiserVerts(cands, etat, touche, tdc, methode, res) {
        var raisons = {};
        var verts = cands.filter(function (c) { return c.type === "vert" && !touche[c.cle]; })
            .sort(function (a, b) { return a.trajetSec - b.trajetSec; });
        var selection = function () { return cands.filter(function (c) { return !!etat[c.cle]; }); };
        var valeur = function () { return bilanRouges(selection(), tdc, methode, res).total; };
        verts.forEach(function (c) { etat[c.cle] = true; });
        var tout = valeur();
        verts.forEach(function (c) { etat[c.cle] = false; });
        var aucun = valeur();
        verts.forEach(function (c) { etat[c.cle] = true; });
        if (aucun <= tout) return raisons;           // aucun vert ne gêne les rouges

        var retires = [];
        while (valeur() < aucun) {                   // retire le vert dont l'absence aide le plus
            var meilleur = null;
            verts.forEach(function (g) {
                if (!etat[g.cle]) return;
                etat[g.cle] = false;
                var v = valeur();
                etat[g.cle] = true;
                if (!meilleur || v > meilleur.v) meilleur = { g: g, v: v };
            });
            if (!meilleur) break;
            etat[meilleur.g.cle] = false;
            retires.push(meilleur.g);
        }
        retires.slice().sort(function (a, b) { return a.trajetSec - b.trajetSec; }).forEach(function (g) {
            etat[g.cle] = true;                      // on le remet s'il ne gêne finalement pas
            if (valeur() < aucun) etat[g.cle] = false;
        });
        retires.forEach(function (g) {
            if (etat[g.cle]) return;
            var sans = bilanRouges(selection(), tdc, methode, res);
            etat[g.cle] = true;
            var avec = bilanRouges(selection(), tdc, methode, res);
            etat[g.cle] = false;
            var touchee = cands.filter(function (c) { return c.type === "rouge" && (sans.par[c.cle] || 0) > (avec.par[c.cle] || 0); })[0];
            raisons[g.cle] = touchee
                ? (!avec.par[touchee.cle]
                    ? "annulerait l'attaque sur " + touchee.pseudo
                    : (avec.vagues[touchee.cle] < sans.vagues[touchee.cle]
                        ? "réduirait les vagues sur " + touchee.pseudo + " (" + sans.vagues[touchee.cle] + " → " + avec.vagues[touchee.cle] + ")"
                        : "réduirait la prise sur " + touchee.pseudo + " (" + formater(sans.par[touchee.cle]) + " → " + formater(avec.par[touchee.cle]) + ")"))
                : "gêne un rouge";
        });
        return raisons;
    }
    // </optim-verts>

    function construireMultifloodChasseurs(donnees) {
        if (!actif() || document.getElementById("fz_multifloodChasseurs")) return;
        var table = document.getElementById("tabMembresAlliance");
        var tdcEl = document.getElementById("quantite_tdc");
        if (!table || !tdcEl) return;

        var monTerrainInit = nombre(tdcEl.textContent);
        var classement = classer(donnees, MOI);
        var membresMap = extraireMembresTableauMultiflood();

        var candidatsBruts = [];
        Object.keys(membresMap).forEach(function (cle) {
            if (cle === MOI.toLowerCase()) return;
            var estRouge = !!classement.rouge[cle];
            var estVert = !!classement.vert[cle];
            if (!estRouge && !estVert) return;
            var m = membresMap[cle];
            if (!m.terrain) return;
            if (!attaqueAutorisee(monTerrainInit, m.terrain)) return;
            candidatsBruts.push({
                cle: cle,
                pseudo: m.pseudo,
                type: estRouge ? "rouge" : "vert",
                labelType: estRouge ? "Rouge (Retour)" : "Vert (À flooder)",
                rang: classement.rangs[cle] || null,
                terrain: m.terrain,
                idAttaque: m.idAttaque,
                profil: null,
                trajetSec: 999999
            });
        });

        var box = document.createElement("fieldset");
        box.id = "fz_multifloodChasseurs";
        box.style.cssText = "margin-bottom:14px;padding:10px;border:1px solid #888;border-radius:8px;font:12px/1.4 Verdana,Tahoma,sans-serif;";
        box.innerHTML =
            '<legend><span class="titre">Multiflood Chasseurs à portée</span></legend>' +
            '<div style="display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin-bottom:8px;">' +
                '<label>Mon TdC : <input type="number" id="fz_mf_tdc" min="0" step="1" value="' + monTerrainInit + '" style="width:95px;"></label>' +
                '<label>Vitesse attaque : <input type="number" id="fz_mf_va" min="0" step="1" value="0" style="width:60px;"></label>' +
                '<button type="button" id="fz_mf_refreshVa" class="fz_btn fz_info" style="padding:3px 8px;font-size:11px;" title="Relire la vitesse d\'attaque">↻ VA</button>' +
                '<label>Méthode : <select id="fz_mf_methode">' +
                    NOMS_METHODE.map(function (n, idx) {
                        return '<option value="' + idx + '"' + (idx == METHODE_FLOOD_DEFAUT ? ' selected' : '') + '>' + n + '</option>';
                    }).join("") +
                '</select></label>' +
                '<button type="button" id="fz_mf_toutDecocher" class="fz_btn fz_ko" style="padding:3px 10px;font-size:11px;">Tout décocher</button>' +
            '</div>' +
            '<div id="fz_mf_liste" style="max-height:260px;overflow:auto;border:1px solid #ccc;padding:6px;background:rgba(255,255,255,0.6);">Chargement des distances et de la vitesse d\'attaque...</div>' +
            '<div id="fz_mf_alerte" style="font-size:12px;font-weight:bold;color:#C5130F;white-space:pre-line;margin-top:4px;"></div>' +
            '<div style=\"font-size:11px;color:#555;margin-top:4px;\">Les verts qui réduisent le nombre de vagues possibles sur un rouge (ou l\'annulent) sont décochés automatiquement ; tu peux les recocher.</div>' +
            '<div style="margin-top:8px;display:flex;gap:10px;align-items:center;flex-wrap:wrap;">' +
                '<button type="button" id="fz_mf_lancer" class="fz_btn fz_ok" style="padding:5px 16px;font-size:12px;">Lancer le multiflood</button>' +
                '<button type="button" id="fz_mf_reprendre" class="fz_btn fz_info" style="padding:5px 14px;font-size:12px;display:none;">Reprendre</button>' +
                '<button type="button" id="fz_mf_recap_btn" class="fz_btn fz_info" style="padding:5px 12px;font-size:12px;display:none;">Récapitulatif</button>' +
                '<span id="fz_mf_statut" style="font-weight:bold;"></span>' +
            '</div>';

        table.parentNode.insertBefore(box, table);

        var etatSelection = {};
        candidatsBruts.forEach(function (c) { etatSelection[c.cle] = true; });
        var touche = {}, raisonsAuto = {};   // touche : cases modifiées à la main (jamais changées automatiquement)
        var moiPosCache = null;

        function recalculerTrajets() {
            var vaInput = document.getElementById("fz_mf_va");
            var vaCourante = vaInput ? Math.max(0, parseInt(vaInput.value, 10) || 0) : 0;
            if (!moiPosCache) return;
            candidatsBruts.forEach(function (c) {
                if (c.profil) {
                    c.trajetSec = tempsTrajet(vaCourante, moiPosCache, c.profil);
                }
            });
        }

        // Troupes disponibles et attaques déjà en route (lues sur le formulaire d'attaque d'une cible)
        var infoTroupes = null;
        function ressourcesCourantes() {
            var va = Math.max(0, parseInt((document.getElementById("fz_mf_va") || {}).value, 10) || 0);
            var res = { max: Math.max(1, va + 2), budget: Infinity, troupes: Infinity };
            if (infoTroupes) {
                res.budget = Math.max(1, va + 2 - infoTroupes.enRoute);
                res.troupes = infoTroupes.total;
            }
            return res;
        }
        function chargerTroupes() {
            var c = candidatsBruts.filter(function (x) { return !!x.idAttaque; })[0];
            if (!c) return;
            lireFormulaireAttaqueMultiflood(c.idAttaque).then(function (info) {
                infoTroupes = { total: sommeUnites(info.dispo), enRoute: info.enRoute };
                rendreListe();
            }).catch(function () {});
        }

        function rendreListe() {
            var listeEl = document.getElementById("fz_mf_liste");
            var tdcCourant = Math.max(0, nombre(document.getElementById("fz_mf_tdc").value));
            var methCourante = parseInt(document.getElementById("fz_mf_methode").value, 10) || 0;
            if (!listeEl) return;

            recalculerTrajets();

            if (!candidatsBruts.length) {
                listeEl.innerHTML = "Aucun chasseur vert ou rouge à portée actuellement.";
                return;
            }

            var ressources = ressourcesCourantes();
            raisonsAuto = moiPosCache ? optimiserVerts(candidatsBruts, etatSelection, touche, tdcCourant, methCourante, ressources) : {};
            var selectionActive = candidatsBruts.filter(function (c) { return !!etatSelection[c.cle]; });
            var sim = evaluerSequenceMultiflood(selectionActive, tdcCourant, methCourante);
            var alerteEl = document.getElementById("fz_mf_alerte");
            if (alerteEl) alerteEl.textContent = moiPosCache ? alerteRessources(selectionActive, tdcCourant, methCourante, ressources).join("\n") : "";

            var html = '<table style="width:100%;border-collapse:collapse;">' +
                '<tr style="font-weight:bold;border-bottom:1px solid #999;">' +
                    '<td style="width:26px;">Sel.</td>' +
                    '<td>Chasseur</td>' +
                    '<td>Statut</td>' +
                    '<td>Terrain</td>' +
                    '<td>Trajet</td>' +
                    '<td>Portée séquentielle</td>' +
                '</tr>';

            var triees = candidatsBruts.slice().sort(function (a, b) { return a.trajetSec - b.trajetSec; });
            triees.forEach(function (c) {
                var coche = !!etatSelection[c.cle];
                var infoSeq = sim.etats[c.cle];
                var bloqueeParSequence = coche && infoSeq && !infoSeq.valide;
                var bg = c.type === "rouge" ? COULEUR_ROUGE : COULEUR_VERT;
                var trajetTxt = (c.trajetSec < 999999) ? dureeCourte(c.trajetSec) : "?";
                var porteeTxt = !coche
                    ? (raisonsAuto[c.cle]
                        ? '<span style=\"color:#a65f00;\">Décoché auto : ' + raisonsAuto[c.cle] + '</span>'
                        : '<span style=\"color:#666;\">Non sélectionné</span>')
                    : (infoSeq && infoSeq.valide
                        ? '<span style="color:#2e6f2e;font-weight:bold;">✓ ' + infoSeq.raison + '</span>'
                        : '<span style="color:#C5130F;font-weight:bold;">⚠ ' + (infoSeq ? infoSeq.raison : "Hors de portée") + '</span>');

                html += '<tr style="background:' + bg + ';border-bottom:1px solid rgba(0,0,0,0.08);">' +
                    '<td><input type="checkbox" class="fz_mf_chk" data-cle="' + c.cle + '"' + (coche ? ' checked' : '') + '></td>' +
                    '<td><strong>' + (c.rang ? ("[" + c.rang + "] ") : "") + c.pseudo + '</strong></td>' +
                    '<td>' + c.labelType + '</td>' +
                    '<td>' + formater(c.terrain) + '</td>' +
                    '<td>' + trajetTxt + '</td>' +
                    '<td style="' + (bloqueeParSequence ? 'background:rgba(255,255,255,0.85);' : '') + '">' + porteeTxt + '</td>' +
                '</tr>';
            });

            html += "</table>";
            listeEl.innerHTML = html;

            Array.prototype.forEach.call(listeEl.querySelectorAll(".fz_mf_chk"), function (chk) {
                chk.addEventListener("change", function () {
                    var k = chk.getAttribute("data-cle");
                    etatSelection[k] = chk.checked;
                    touche[k] = true;
                    rendreListe();
                });
            });
        }

        function chargerDonneesEtTrajets(forceRefreshVa) {
            if (forceRefreshVa) {
                try { localStorage.removeItem("fz_chasseurs_va"); } catch (e) {}
                FZ_NIVEAUX.oublier();
            }
            Promise.all([
                lireVitesseAttaqueMultiflood(),
                lireMaPosition().catch(function () { return null; })
            ]).then(function (res) {
                var vaVal = (typeof res[0] == "number") ? res[0] : 0;
                var vaInput = document.getElementById("fz_mf_va");
                if (vaInput) vaInput.value = vaVal;
                moiPosCache = res[1];

                if (!moiPosCache) return;
                return Promise.all(candidatsBruts.map(function (c) {
                    if (c.profil) {
                        c.trajetSec = tempsTrajet(vaVal, moiPosCache, c.profil);
                        return Promise.resolve();
                    }
                    return lireProfil(c.pseudo).then(function (p) {
                        c.profil = p;
                        if (p.terrain) c.terrain = p.terrain;
                        if (!c.idAttaque && p.id) c.idAttaque = p.id;
                        c.trajetSec = tempsTrajet(vaVal, moiPosCache, p);
                    }).catch(function () {});
                }));
            }).catch(function () {}).then(function () {
                rendreListe();
                chargerTroupes();
            });
        }

        chargerDonneesEtTrajets(false);

        document.getElementById("fz_mf_refreshVa").addEventListener("click", function () {
            chargerDonneesEtTrajets(true);
        });
        document.getElementById("fz_mf_va").addEventListener("input", rendreListe);
        document.getElementById("fz_mf_va").addEventListener("change", rendreListe);
        document.getElementById("fz_mf_tdc").addEventListener("input", rendreListe);
        document.getElementById("fz_mf_methode").addEventListener("change", rendreListe);

        

        document.getElementById("fz_mf_toutDecocher").addEventListener("click", function () {
            candidatsBruts.forEach(function (c) { etatSelection[c.cle] = false; touche[c.cle] = true; });
            rendreListe();
        });


        function lireFormulaireAttaqueMultiflood(idAttaque) {
            return fetch(location.origin + "/ennemie.php?Attaquer=" + encodeURIComponent(idAttaque), {
                credentials: "same-origin"
            }).then(function (r) { return r.text(); }).then(function (html) {
                var doc = new DOMParser().parseFromString(html, "text/html");
                var jetons = doc.querySelectorAll("#t");
                var jeton = jetons[jetons.length - 1];
                var dispo = ORDRE_POST.map(function (postIdx) {
                    var el = doc.getElementById("unite" + postIdx);
                    return el ? Math.max(0, nombre(el.value)) : 0;
                });
                var centreTxt = (doc.getElementById("centre") || doc.body).textContent || "";
                var enRoute = centreTxt.split(/- Vous allez attaquer|- Des renforts arrivent/g).length;
                return {
                    tokenName: jeton ? jeton.getAttribute("name") : null,
                    tokenVal: jeton ? jeton.getAttribute("value") : null,
                    dispo: dispo,
                    enRoute: enRoute
                };
            });
        }

        document.getElementById("fz_mf_lancer").addEventListener("click", function () {
            var statutEl = document.getElementById("fz_mf_statut");
            var tdcCourant = Math.max(0, nombre(document.getElementById("fz_mf_tdc").value));
            var methCourante = parseInt(document.getElementById("fz_mf_methode").value, 10) || 0;
            var vaCourante = Math.max(0, parseInt((document.getElementById("fz_mf_va") || {}).value, 10) || 0);
            recalculerTrajets();
            var selection = candidatsBruts.filter(function (c) { return !!etatSelection[c.cle]; });
            var sim = evaluerSequenceMultiflood(selection, tdcCourant, methCourante);

            var aEnvoyer = sim.ordonnees.filter(function (c) {
                return sim.etats[c.cle] && sim.etats[c.cle].valide && c.idAttaque;
            });

            var bloques = sim.ordonnees.filter(function (c) {
                return !(sim.etats[c.cle] && sim.etats[c.cle].valide);
            });

            if (bloques.length) {
                bloques.forEach(function (b) { etatSelection[b.cle] = false; });
                rendreListe();
                statutEl.style.color = "#C5130F";
                statutEl.textContent = "Cible(s) hors de portée après arrivée précédente décochée(s) : vérifiez avant envoi (" + aEnvoyer.length + " prête(s)).";
                return;
            }

            if (!aEnvoyer.length) {
                statutEl.style.color = "#C5130F";
                statutEl.textContent = "Aucune cible valide avec ID d'attaque disponible.";
                return;
            }

            var idxEnvoi = 0;
            var envoyesOk = 0;
            var envoyesKo = 0;
            var logsRecap = [];
            var enPause = false;
            var repriseCallback = null;
            var btnReprendre = document.getElementById("fz_mf_reprendre");
            var btnRecap = document.getElementById("fz_mf_recap_btn");

            function escHtml(str) {
                return String(str || "")
                    .replace(/&/g, "&amp;")
                    .replace(/</g, "&lt;")
                    .replace(/>/g, "&gt;")
                    .replace(/"/g, "&quot;");
            }

            function ouvrirFenetreRecap() {
                var existante = document.getElementById("fz_mf_recap_modal");
                if (existante) existante.remove();

                fzInjecterThemeFenetres();

                var okItems = logsRecap.filter(function (x) { return x.statut === "ok"; });
                var koItems = logsRecap.filter(function (x) { return x.statut === "ko"; });

                var overlay = document.createElement("div");
                overlay.id = "fz_mf_recap_modal";
                overlay.className = "fz-fond";
                overlay.style.cssText = "display:flex;align-items:center;justify-content:center;padding:8px;z-index:2147483645;";

                var modal = document.createElement("section");
                modal.className = "fz-panneau fz-panneau-auto";
                modal.style.cssText = "position:relative;top:auto;left:auto;right:auto;margin:0;width:min(94vw,660px);max-width:660px;";

                var rowsHtml = logsRecap.map(function (item) {
                    var estOk = item.statut === "ok";
                    var bgRow = estOk ? "rgba(105,168,73,0.18)" : "rgba(215,121,89,0.22)";
                    var badge = estOk
                        ? '<span style="color:#1e5c12;font-weight:bold;">✓ Succès</span>'
                        : '<span style="color:#a32d46;font-weight:bold;">✗ Échec</span>';
                    return '<tr style="background:' + bgRow + ';border-bottom:1px solid rgba(136,96,44,0.3);">' +
                        '<td style="padding:7px 8px;text-align:left;">' + badge + '</td>' +
                        '<td style="padding:7px 8px;font-weight:bold;text-align:left;">' + escHtml(item.pseudo) + '</td>' +
                        '<td style="padding:7px 8px;text-align:left;white-space:normal;">' + escHtml(item.detail) + (item.vagues ? '<br>' + item.vagues.map(escHtml).join('<br>') : '') + '</td>' +
                    '</tr>';
                }).join("");

                modal.innerHTML =
                    '<div class="fz-entete">' +
                        '<strong class="fz-titre">Récapitulatif Multiflood</strong>' +
                        '<button type="button" id="fz_mf_recap_close" class="fz-bouton fz-fermer">Fermer</button>' +
                    '</div>' +
                    '<div class="fz-corps">' +
                        '<div class="fz-cartes" style="grid-template-columns:repeat(2,minmax(0,1fr));">' +
                            '<div class="fz-carte fz-succes"><span>Envois réussis</span><strong>' + okItems.length + '</strong></div>' +
                            '<div class="fz-carte fz-echec"><span>Échecs</span><strong>' + koItems.length + '</strong></div>' +
                        '</div>' +
                        '<div class="fz-table-scroll">' +
                            '<table style="margin:0;">' +
                                '<thead><tr style="background:var(--fz-gradient-carte);font-weight:bold;">' +
                                    '<th style="text-align:left;">État</th>' +
                                    '<th style="text-align:left;">Cible</th>' +
                                    '<th style="text-align:left;">Détail</th>' +
                                '</tr></thead>' +
                                '<tbody>' + (rowsHtml || '<tr><td colspan="3" style="padding:10px;text-align:center;">Aucune donnée enregistrée.</td></tr>') + '</tbody>' +
                            '</table>' +
                        '</div>' +
                    '</div>';

                overlay.appendChild(modal);
                document.body.appendChild(overlay);

                document.getElementById("fz_mf_recap_close").onclick = function () { overlay.remove(); };
                overlay.addEventListener("click", function (ev) {
                    if (ev.target === overlay) overlay.remove();
                });
            }

            if (btnRecap) {
                btnRecap.style.display = "none";
                btnRecap.onclick = ouvrirFenetreRecap;
            }

            function mettreEnPause(message, cb) {
                enPause = true;
                repriseCallback = cb;
                statutEl.style.color = "#C5130F";
                statutEl.textContent = message + " (EN PAUSE — cliquez sur Reprendre)";
                if (btnReprendre) btnReprendre.style.display = "";
                if (btnRecap && logsRecap.length) btnRecap.style.display = "";
            }

            if (btnReprendre) {
                btnReprendre.style.display = "none";
                btnReprendre.onclick = function () {
                    if (!enPause) return;
                    enPause = false;
                    btnReprendre.style.display = "none";
                    var nextCb = repriseCallback;
                    repriseCallback = null;
                    if (typeof nextCb === "function") nextCb();
                };
            }

            function envoyerSuivant() {
                if (enPause) return;
                if (idxEnvoi >= aEnvoyer.length) {
                    if (btnReprendre) btnReprendre.style.display = "none";
                    if (btnRecap && logsRecap.length) btnRecap.style.display = "";
                    statutEl.style.color = envoyesKo ? "#C5130F" : "#2e6f2e";
                    statutEl.textContent = "Multiflood terminé : " + envoyesOk + " envoyé(s), " + envoyesKo + " échec(s).";
                    ouvrirFenetreRecap();
                    return;
                }
                var cible = aEnvoyer[idxEnvoi++];
                statutEl.style.color = "#2e6f2e";
                statutEl.textContent = "Préparation " + idxEnvoi + "/" + aEnvoyer.length + " : " + cible.pseudo + "...";

                lireFormulaireAttaqueMultiflood(cible.idAttaque).then(function (infoForm) {
                    var baseUnites = infoForm.dispo.slice();

                    var totalDispo = sommeUnites(baseUnites);
                    if (!totalDispo) {
                        envoyesKo++;
                        logsRecap.push({
                            statut: "ko",
                            pseudo: cible.pseudo,
                            detail: "Aucune unité disponible"
                        });
                        statutEl.style.color = "#C5130F";
                        statutEl.textContent = "Aucune unité disponible pour " + cible.pseudo + " (" + (idxEnvoi) + "/" + aEnvoyer.length + ").";
                        setTimeout(envoyerSuivant, 600);
                        return;
                    }

                    var nbVaguesMax = Math.max(1, vaCourante + 2 - infoForm.enRoute);
                    var prises = [];
                    var resteTroupes = totalDispo;
                    var curA = tdcCourant;
                    var curB = cible.terrain;

                    if (methCourante == 1) {
                        while (curA < Math.floor(curB * 1.4) && prises.length < nbVaguesMax && resteTroupes > 0 && attaqueAutorisee(curA, curB)) {
                            var pOpt = Math.min(resteTroupes, Math.floor(curB * 0.2));
                            if (pOpt <= 0) break;
                            prises.push(pOpt);
                            resteTroupes -= pOpt;
                            curA += pOpt;
                            curB = Math.max(0, curB - pOpt);
                        }
                        if (resteTroupes > 0 && prises.length < nbVaguesMax - 1 && attaqueAutorisee(curA, curB)) {
                            var limite = Math.floor((curB * 2 - curA) / 3) - 1;
                            var pLim = (limite > 0 && resteTroupes >= limite) ? limite : resteTroupes;
                            pLim = Math.min(resteTroupes, pLim);
                            if (pLim > 0) {
                                prises.push(pLim);
                                resteTroupes -= pLim;
                                var gainLim = Math.min(pLim, Math.floor(curB * 0.2));
                                curA += gainLim;
                                curB = Math.max(0, curB - gainLim);
                            }
                        }
                        if (resteTroupes > 0 && prises.length < nbVaguesMax && attaqueAutorisee(curA, curB)) {
                            var pLast = Math.min(resteTroupes, Math.floor(curB * 0.2));
                            if (pLast > 0) {
                                prises.push(pLast);
                                resteTroupes -= pLast;
                                curA += pLast;
                                curB = Math.max(0, curB - pLast);
                            }
                        }
                    } else if (methCourante == 2) {
                        var part = Math.max(1, Math.floor(totalDispo / nbVaguesMax));
                        for (var v = 0; v < nbVaguesMax && resteTroupes > 0 && attaqueAutorisee(curA, curB); v++) {
                            var cap = Math.floor(curB * 0.2);
                            var pVal = Math.min(resteTroupes, part, cap);
                            if (pVal <= 0) break;
                            prises.push(pVal);
                            resteTroupes -= pVal;
                            curA += pVal;
                            curB = Math.max(0, curB - pVal);
                        }
                    } else {
                        for (var v2 = 0; v2 < nbVaguesMax && resteTroupes > 0 && attaqueAutorisee(curA, curB); v2++) {
                            var pm = Math.min(resteTroupes, Math.floor(curB * 0.2));
                            if (pm <= 0) break;
                            prises.push(pm);
                            resteTroupes -= pm;
                            curA += pm;
                            curB = Math.max(0, curB - pm);
                        }
                    }

                    if (!prises.length) {
                        envoyesKo++;
                        logsRecap.push({
                            statut: "ko",
                            pseudo: cible.pseudo,
                            detail: "Cible hors de portée lors de l'envoi"
                        });
                        statutEl.style.color = "#C5130F";
                        statutEl.textContent = "Cible hors de portée lors de l'envoi : " + cible.pseudo + ".";
                        setTimeout(envoyerSuivant, 600);
                        return;
                    }

                    var rep = repartirFlood(baseUnites, prises);
                    var vagueIndex = 0;

                    var totalCibleEnvoyees = rep.reduce(function (acc, vag) { return acc + sommeUnites(vag); }, 0);
                    var typesUtilises = [];
                    var vuType = {};
                    rep.forEach(function (vag) {
                        vag.forEach(function (q, idxU) {
                            if (q > 0 && !vuType[idxU]) {
                                vuType[idxU] = true;
                                typesUtilises.push(NOMS_UNITE[idxU] || ("Unité " + (idxU + 1)));
                            }
                        });
                    });
                    var plageUnites = typesUtilises.length
                        ? (" [" + typesUtilises.join(", ") + "]")
                        : "";

                    var detailVagues = rep.map(function (vag, n) {
                        var compo = [];
                        vag.forEach(function (q, idxU) {
                            if (q > 0) compo.push(formater(q) + " " + (NOMS_UNITE[idxU] || ("Unité " + (idxU + 1))));
                        });
                        return "Vague " + (n + 1) + " : " + (compo.join(", ") || "vide");
                    });

                    var cibleEchecs = 0;
                    var cibleReponses = [];

                    function envoyerVague() {
                        if (vagueIndex >= rep.length) {
                            if (cibleEchecs > 0) {
                                envoyesKo++;
                                var detailKo = cibleEchecs + " vague(s) refusée(s) : " + cibleReponses.join(" | ");
                                logsRecap.push({
                                    statut: "ko",
                                    pseudo: cible.pseudo,
                                    detail: detailKo
                                });
                                mettreEnPause(
                                    "ÉCHEC sur " + cible.pseudo + " (" + detailKo + ") [" + idxEnvoi + "/" + aEnvoyer.length + "]",
                                    envoyerSuivant
                                );
                                return;
                            } else {
                                envoyesOk++;
                                var detailOk = formater(totalCibleEnvoyees) + " unité(s)" + plageUnites + " (" + rep.length + " vague(s))";
                                logsRecap.push({
                                    statut: "ok",
                                    pseudo: cible.pseudo,
                                    detail: detailOk,
                                    vagues: detailVagues
                                });
                                statutEl.style.color = "#2e6f2e";
                                statutEl.textContent = "Envoyé sur " + cible.pseudo + " : " + detailOk + " (" + idxEnvoi + "/" + aEnvoyer.length + ").";
                            }
                            setTimeout(envoyerSuivant, 1600);
                            return;
                        }
                        var troupeVague = rep[vagueIndex++];
                        if (!sommeUnites(troupeVague)) {
                            envoyerVague();
                            return;
                        }
                        var p = new URLSearchParams();
                        if (infoForm.tokenName && infoForm.tokenVal) {
                            p.set(infoForm.tokenName, infoForm.tokenVal);
                        }
                        p.set("ChoixArmee", "1");
                        p.set("lieu", "1");
                        p.set("pseudoCible", cible.pseudo);
                        ORDRE_POST.forEach(function (postIdx, j) {
                            p.set("unite" + postIdx, troupeVague[j] || 0);
                        });

                        fetch(location.origin + "/ennemie.php?Attaquer=" + encodeURIComponent(cible.idAttaque), {
                            method: "POST",
                            credentials: "same-origin",
                            headers: { "Content-Type": "application/x-www-form-urlencoded" },
                            body: p.toString()
                        }).then(function (r) { return r.text(); }).then(function (html) {
                            var doc = new DOMParser().parseFromString(html, "text/html");
                            var cs = doc.querySelectorAll("center");
                            var txtCentre = cs.length ? cs[cs.length - 1].textContent.replace(/\s+/g, " ").trim() : "";
                            var ok = txtCentre.indexOf("Vos troupes sont en marche") >= 0;
                            if (!ok) {
                                cibleEchecs++;
                                cibleReponses.push(txtCentre.slice(0, 90) || "réponse inattendue");
                            }
                        }).catch(function () {
                            cibleEchecs++;
                            cibleReponses.push("erreur réseau");
                        }).then(function () {
                            setTimeout(envoyerVague, 1600);
                        });
                    }

                    envoyerVague();
                }).catch(function () {
                    envoyesKo++;
                    logsRecap.push({
                        statut: "ko",
                        pseudo: cible.pseudo,
                        detail: "Impossible de lire le formulaire d'attaque"
                    });
                    setTimeout(envoyerSuivant, 900);
                });
            }

            envoyerSuivant();
        });
    }
    /* ==================== FIN BLOC MULTIFLOOD CHASSEURS (EXTRACTION FACILE) ==================== */

    function planifier(){ clearTimeout(tColor); tColor = setTimeout(function(){ ajouterEpees(); colorier(); }, 150); }
    function demarrer(){
        ajouterEpees();
        if (!actif () || donnees) { planifier(); return; }
        lireSujet().then(function(r){ donnees = r; colorier(); }, function(e){
            var msg = e === "acces" ? "acces refuse au sujet (verifiez ID_SUJET)"
                    : e === "vide" ? "aucune ligne 'pseudo : N cm² le jj/mm/aa' trouvee dans le sujet"
                    : "erreur reseau";
            console.error("Chasseurs :", msg, e);
            alert("Chasseurs : " + msg);
        });
    }
    new MutationObserver(planifier).observe(document.body, {childList: true, subtree: true});
    window.addEventListener("hashchange", demarrer);
    demarrer();
});

/* ════════════════════════════════════════════════════════════════════════════
   HORLOGE — Sous-fonction du module TABLEAU-BORD
   ════════════════════════════════════════════════════════════════════════════ */
lancer('TABLEAU-BORD', function () {
    "use strict";

const WIDGET_ID = 'fz-horloge-autonome';
    const POPOVER_ID = 'fz-horloge-params';
    const MENU_ID = 'fz-horloge-menu';
    const STORAGE_OFFSET_KEY = 'fz_horloge_offset_ms';
    const STORAGE_HIDDEN_KEY = 'fz_horloge_masquee';
    const STORAGE_SIZE_KEY = 'fz_horloge_taille';
    const PAS_MS = 100;
    const TAILLE_DEFAUT = 18, TAILLE_MIN = 10, TAILLE_MAX = 60;
    const Z_HORLOGE = '2147483647';
    // Sous-menus déroulants du bandeau (menuFourmiliere, menuCommunaute, menuAlliance…).
    const SOUS_MENUS = 'ul[id^="menu"], div[id^="menu"]';
    const EST_SOUS_MENU = /^menu[A-Z]/;

    function lireTaille() {
        const val = parseInt(localStorage.getItem(STORAGE_SIZE_KEY) || '', 10);
        return Number.isFinite(val) ? Math.min(TAILLE_MAX, Math.max(TAILLE_MIN, val)) : TAILLE_DEFAUT;
    }

    function enregistrerTaille(px) {
        const n = Math.trunc(Number(px));
        const propre = Number.isFinite(n) ? Math.min(TAILLE_MAX, Math.max(TAILLE_MIN, n)) : TAILLE_DEFAUT;
        localStorage.setItem(STORAGE_SIZE_KEY, String(propre));
    }

    function lireOffsetMs() {
        const val = parseInt(localStorage.getItem(STORAGE_OFFSET_KEY) || '0', 10);
        return Number.isFinite(val) ? val : 0;
    }

    function enregistrerOffsetMs(ms) {
        const propre = Number.isFinite(ms) ? Math.trunc(ms) : 0;
        localStorage.setItem(STORAGE_OFFSET_KEY, String(propre));
    }

    function estMasquee() {
        return localStorage.getItem(STORAGE_HIDDEN_KEY) === '1';
    }

    function enregistrerMasquee(masquee) {
        localStorage.setItem(STORAGE_HIDDEN_KEY, masquee ? '1' : '0');
    }

    function formaterHeure(date) {
        const h = String(date.getHours()).padStart(2, '0');
        const m = String(date.getMinutes()).padStart(2, '0');
        const s = String(date.getSeconds()).padStart(2, '0');
        return `${h}:${m}:${s}`;
    }

    function creerEngrenageSvg(taille = 18) {
        const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
        svg.setAttribute('width', String(taille));
        svg.setAttribute('height', String(taille));
        svg.setAttribute('viewBox', '0 0 24 24');
        svg.setAttribute('fill', 'currentColor');
        svg.style.display = 'block';
        svg.style.pointerEvents = 'none';

        const outer = document.createElementNS('http://www.w3.org/2000/svg', 'path');
        outer.setAttribute(
            'd',
            'M10 2h4v2.35c.78.18 1.51.49 2.16.9l1.66-1.66 2.83 2.83-1.66 1.66c.41.65.72 1.38.9 2.16H22v4h-2.35c-.18.78-.49 1.51-.9 2.16l1.66 1.66-2.83 2.83-1.66-1.66c-.65.41-1.38.72-2.16.9V22h-4v-2.35c-.78-.18-1.51-.49-2.16-.9l-1.66 1.66-2.83-2.83 1.66-1.66a7.96 7.96 0 0 1-.9-2.16H2v-4h2.35c.18-.78.49-1.51.9-2.16L3.69 5.68l2.83-2.83 1.66 1.66c.65-.41 1.38-.72 2.16-.9V2z'
        );

        const hole = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
        hole.setAttribute('cx', '12');
        hole.setAttribute('cy', '12');
        hole.setAttribute('r', '3.3');
        hole.setAttribute('fill', '#dfc28a');

        svg.append(outer, hole);
        return svg;
    }

    function creerPopover() {
        fzInjecterThemeFenetres();
        const pop = document.createElement('div');
        pop.id = POPOVER_ID;
        pop.className = 'fz-popover';
        pop.style.cssText = [
            'display:none',
            'position:fixed',
            'padding:8px 10px',
            'z-index:2147483647',
            'min-width:190px',
            'max-width:calc(100vw - 16px)',
            'user-select:none'
        ].join(';');

        const titrePop = document.createElement('div');
        titrePop.className = 'fz-popover-titre';
        titrePop.innerHTML = '<span>Horloge</span>';

        const btnMiniStyle = [
            'padding:3px 8px',
            'min-height:26px',
            'font-size:11px'
        ].join(';');

        const ligneMs = document.createElement('div');
        ligneMs.style.cssText = 'display:flex;align-items:center;justify-content:space-between;gap:6px;margin-bottom:6px;';

        const labelMs = document.createElement('span');
        labelMs.textContent = 'Décalage (ms) :';
        labelMs.style.fontWeight = 'bold';

        const inputMs = document.createElement('input');
        inputMs.type = 'number';
        inputMs.step = '50';
        inputMs.value = String(lireOffsetMs());
        inputMs.className = 'fz-champ';
        inputMs.style.cssText = [
            'width:70px',
            'padding:3px 5px',
            'font:12px Arial,sans-serif',
            'text-align:right'
        ].join(';');

        ligneMs.append(labelMs, inputMs);

        const ligneRapide = document.createElement('div');
        ligneRapide.style.cssText = 'display:flex;align-items:center;justify-content:space-between;gap:4px;margin-bottom:6px;';

        const btnMoins = document.createElement('button');
        btnMoins.type = 'button';
        btnMoins.className = 'fz-bouton';
        btnMoins.textContent = `-${PAS_MS}`;
        btnMoins.style.cssText = btnMiniStyle;

        const btnPlus = document.createElement('button');
        btnPlus.type = 'button';
        btnPlus.className = 'fz-bouton';
        btnPlus.textContent = `+${PAS_MS}`;
        btnPlus.style.cssText = btnMiniStyle;

        const btnZero = document.createElement('button');
        btnZero.type = 'button';
        btnZero.className = 'fz-bouton';
        btnZero.textContent = '0 ms';
        btnZero.style.cssText = btnMiniStyle;

        ligneRapide.append(btnMoins, btnPlus, btnZero);

        const ligneTaille = document.createElement('div');
        ligneTaille.style.cssText = 'display:flex;align-items:center;justify-content:space-between;gap:6px;margin-bottom:6px;';

        const labelTaille = document.createElement('span');
        labelTaille.textContent = 'Taille (px) :';
        labelTaille.style.fontWeight = 'bold';

        const groupeTaille = document.createElement('span');
        groupeTaille.style.cssText = 'display:inline-flex;align-items:center;gap:4px;';

        const btnTailleMoins = document.createElement('button');
        btnTailleMoins.type = 'button';
        btnTailleMoins.className = 'fz-bouton';
        btnTailleMoins.textContent = '−';
        btnTailleMoins.style.cssText = btnMiniStyle;

        const inputTaille = document.createElement('input');
        inputTaille.type = 'number';
        inputTaille.min = String(TAILLE_MIN);
        inputTaille.max = String(TAILLE_MAX);
        inputTaille.step = '1';
        inputTaille.value = String(lireTaille());
        inputTaille.className = 'fz-champ';
        inputTaille.dataset.fzTaille = '1';
        inputTaille.style.cssText = 'width:52px;padding:3px 5px;font:12px Arial,sans-serif;text-align:right';

        const btnTaillePlus = document.createElement('button');
        btnTaillePlus.type = 'button';
        btnTaillePlus.className = 'fz-bouton';
        btnTaillePlus.textContent = '+';
        btnTaillePlus.style.cssText = btnMiniStyle;

        groupeTaille.append(btnTailleMoins, inputTaille, btnTaillePlus);
        ligneTaille.append(labelTaille, groupeTaille);

        const ligneMasquer = document.createElement('label');
        ligneMasquer.style.cssText = 'display:flex;align-items:center;gap:6px;cursor:pointer;font-size:12px;';

        const chkMasquer = document.createElement('input');
        chkMasquer.type = 'checkbox';
        chkMasquer.checked = estMasquee();
        chkMasquer.style.margin = '0';
        chkMasquer.style.cursor = 'pointer';

        const txtMasquer = document.createElement('span');
        txtMasquer.textContent = 'Masquer l’horloge (rappel : menu Fourmilière → Horloge)';

        ligneMasquer.append(chkMasquer, txtMasquer);
        pop.append(titrePop, ligneMs, ligneRapide, ligneTaille, ligneMasquer);

        function appliquerOffset(nouveauMs) {
            enregistrerOffsetMs(nouveauMs);
            inputMs.value = String(lireOffsetMs());
            majAffichage();
        }

        function appliquerTailleChoisie(px) {
            enregistrerTaille(px);
            inputTaille.value = String(lireTaille());
            appliquerTaille();
            positionnerElements();
        }

        inputTaille.addEventListener('change', () => appliquerTailleChoisie(parseInt(inputTaille.value, 10)));
        btnTailleMoins.addEventListener('click', e => { e.preventDefault(); e.stopPropagation(); appliquerTailleChoisie(lireTaille() - 1); });
        btnTaillePlus.addEventListener('click', e => { e.preventDefault(); e.stopPropagation(); appliquerTailleChoisie(lireTaille() + 1); });

        inputMs.addEventListener('change', () => {
            const parsed = parseInt(inputMs.value, 10);
            appliquerOffset(Number.isFinite(parsed) ? parsed : 0);
        });

        btnMoins.addEventListener('click', e => {
            e.preventDefault();
            e.stopPropagation();
            appliquerOffset(lireOffsetMs() - PAS_MS);
        });

        btnPlus.addEventListener('click', e => {
            e.preventDefault();
            e.stopPropagation();
            appliquerOffset(lireOffsetMs() + PAS_MS);
        });

        btnZero.addEventListener('click', e => {
            e.preventDefault();
            e.stopPropagation();
            appliquerOffset(0);
        });

        chkMasquer.addEventListener('change', () => {
            enregistrerMasquee(chkMasquer.checked);
            pop.style.display = 'none';
            synchroniser();
        });

        pop.addEventListener('click', e => e.stopPropagation());

        return pop;
    }

    // Entrée « Horloge » du menu Fourmilière : affiche / masque l'horloge.
    const ICONE_MENU = '<svg viewBox="0 0 64 64" width="36" height="36" fill="none" stroke="#fff" stroke-linecap="round" stroke-linejoin="round"><circle cx="32" cy="32" r="26" stroke-width="5"/><path d="M32 17v16l11 7" stroke-width="5"/></svg>';

    function ajouterAuMenu() {
        if (document.getElementById(MENU_ID)) return;
        const menu = document.getElementById('menuFourmiliere');
        const modele = menu && (menu.querySelector('a.boutonMaFourmiliere') || menu.querySelector('li > a'));
        if (!modele) return;
        const li = modele.closest('li').cloneNode(true);
        li.id = MENU_ID;
        const a = li.querySelector('a');
        a.className = '';
        a.href = '#';
        a.removeAttribute('target');
        const icone = a.querySelector('span') || document.createElement('span');
        icone.removeAttribute('class');
        const image = 'data:image/svg+xml,' + encodeURIComponent(ICONE_MENU.replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" '));
        icone.style.setProperty('background', 'url("' + image + '") center / contain no-repeat', 'important');
        a.textContent = '';
        a.append(icone, 'Horloge');
        // La fermeture du menu est gérée par le bloc BANDEAU (début du script).
        a.addEventListener('click', (e) => {
            e.preventDefault();
            e.stopPropagation();
            enregistrerMasquee(!estMasquee());
            const pop = document.getElementById(POPOVER_ID);
            const chk = pop && pop.querySelector('input[type="checkbox"]');
            if (chk) chk.checked = estMasquee();
            synchroniser();
        });
        menu.append(li);
    }

    function creerHorloge() {
        const wrap = document.createElement('div');
        wrap.id = WIDGET_ID;
        wrap.style.cssText = [
            'display:inline-flex',
            'align-items:center',
            'gap:8px',
            'position:fixed',
            'height:32px',
            'padding:0 10px',
            'border:1px solid #A8945A',
            'border-radius:8px',
            'background:#E2D19A',
            'color:#000',
            'font:bold 18px/30px Verdana,Tahoma,sans-serif',
            'box-shadow:none',
            'user-select:none',
            'z-index:' + Z_HORLOGE
        ].join(';');

        const affichageHeure = document.createElement('span');
        affichageHeure.id = 'fz-horloge-heure';
        affichageHeure.style.cssText = 'font-variant-numeric:tabular-nums;';

        const btnGear = document.createElement('button');
        btnGear.type = 'button';
        btnGear.title = 'Paramètres de l’horloge';
        btnGear.style.cssText = [
            'display:inline-flex',
            'align-items:center',
            'justify-content:center',
            'width:22px',
            'height:22px',
            'padding:0',
            'border:1px solid #A8945A',
            'border-radius:8px',
            'background:rgba(255,255,255,0.55)',
            'color:#000',
            'cursor:pointer'
        ].join(';');
        btnGear.appendChild(creerEngrenageSvg(16));

        btnGear.addEventListener('click', e => {
            e.preventDefault();
            e.stopPropagation();
            const pop = document.getElementById(POPOVER_ID);
            if (!pop) return;
            const visible = pop.style.display === 'block';
            pop.style.display = visible ? 'none' : 'block';
            if (!visible) {
                const inp = pop.querySelector('input[type="number"]:not([data-fz-taille])');
                const inpTaille = pop.querySelector('input[data-fz-taille]');
                const chk = pop.querySelector('input[type="checkbox"]');
                if (inp) inp.value = String(lireOffsetMs());
                if (inpTaille) inpTaille.value = String(lireTaille());
                if (chk) chk.checked = estMasquee();
                positionnerElements();
            }
        });

        wrap.append(affichageHeure, btnGear);
        return wrap;
    }

    // Taille réglable : tout est proportionnel au corps du texte (18 px = taille d'origine, hauteur 32 px).
    function appliquerTaille() {
        const wrap = document.getElementById(WIDGET_ID);
        if (!wrap) return;
        const t = lireTaille();
        const haut = Math.round(t * 32 / 18);
        const gear = Math.max(16, Math.round(t * 22 / 18));
        wrap.style.height = haut + 'px';
        wrap.style.padding = '0 ' + Math.round(t * 10 / 18) + 'px';
        wrap.style.gap = Math.max(4, Math.round(t * 8 / 18)) + 'px';
        wrap.style.font = 'bold ' + t + 'px/' + (haut - 2) + 'px Verdana,Tahoma,sans-serif';
        const btn = wrap.querySelector('button');
        if (btn) {
            btn.style.width = gear + 'px';
            btn.style.height = gear + 'px';
            const svg = btn.querySelector('svg');
            if (svg) {
                const d = String(Math.max(12, Math.round(gear * 16 / 22)));
                svg.setAttribute('width', d);
                svg.setAttribute('height', d);
            }
        }
    }

    // Quand un sous-menu du bandeau est déployé par-dessus l'horloge, l'horloge passe derrière.
    function sousMenuSurHorloge(wrap) {
        const r = wrap.getBoundingClientRect();
        if (!r.width || !r.height) return false;
        for (const m of document.querySelectorAll(SOUS_MENUS)) {
            if (!EST_SOUS_MENU.test(m.id) || wrap.contains(m)) continue;
            const cs = getComputedStyle(m);
            if (cs.display === 'none' || cs.visibility === 'hidden') continue;
            const rm = m.getBoundingClientRect();
            if (rm.width <= 0 || rm.height <= 0) continue;
            if (rm.left < r.right && rm.right > r.left && rm.top < r.bottom && rm.bottom > r.top) return true;
        }
        return false;
    }

    function ajusterProfondeur() {
        const wrap = document.getElementById(WIDGET_ID);
        if (!wrap || wrap.style.display === 'none') return;
        const derriere = sousMenuSurHorloge(wrap);
        const z = derriere ? '-1' : Z_HORLOGE;
        if (wrap.style.zIndex !== z) wrap.style.zIndex = z;
    }

    function majAffichage() {
        const elHeure = document.getElementById('fz-horloge-heure');
        if (!elHeure) return;
        const dateAjustee = new Date(Date.now() + lireOffsetMs());
        elHeure.textContent = formaterHeure(dateAjustee);
    }

    function calculerAncrageSousBandeau() {
        const menu = document.getElementById('menu') || document.querySelector('nav, header');
        const centre = document.getElementById('centre');
        let top = 44;
        let right = 10;
        if (menu) {
            const rect = menu.getBoundingClientRect();
            if (rect.width > 0 && rect.height > 0 && rect.bottom > 0) {
                top = Math.min(window.innerHeight - 36, Math.round(rect.bottom + 4));
                right = Math.max(8, Math.round(window.innerWidth - rect.right));
            }
        }
        // À ras du cadre : bord droit de la zone centrale (#centre) du jeu.
        if (centre) {
            const rc = centre.getBoundingClientRect();
            if (rc.width > 0 && rc.right > 0) {
                right = Math.max(0, Math.round(document.documentElement.clientWidth - rc.right));
            }
        }
        return { top, right };
    }

    function appliquerPosition(el, pos, extraTop = 0) {
        if (!el) return;
        el.style.position = 'fixed';
        el.style.top = `${pos.top + extraTop}px`;
        el.style.right = `${pos.right}px`;
        el.style.left = 'auto';
        if (el.parentElement !== document.body) {
            document.body.appendChild(el);
        }
    }

    function positionnerElements() {
        const pos = calculerAncrageSousBandeau();
        const wrap = document.getElementById(WIDGET_ID);
        const pop = document.getElementById(POPOVER_ID);

        if (wrap) appliquerPosition(wrap, pos, 0);
        if (pop && pop.style.display === 'block') {
            const h = wrap ? wrap.offsetHeight : 32;
            appliquerPosition(pop, pos, h + 3);
            const rPop = pop.getBoundingClientRect();
            if (rPop.left < 8) {
                pop.style.right = 'auto';
                pop.style.left = '8px';
            }
        }
    }

    function synchroniser() {
        if (!document.body) return;

        let wrap = document.getElementById(WIDGET_ID);
        if (!wrap) {
            wrap = creerHorloge();
            document.body.appendChild(wrap);
        }

        let pop = document.getElementById(POPOVER_ID);
        if (!pop) {
            pop = creerPopover();
            document.body.appendChild(pop);
        }

        ajouterAuMenu();

        // Masquée : l'horloge disparaît complètement (on la rappelle par le menu Fourmilière → Horloge).
        const masquee = estMasquee();
        wrap.style.display = masquee ? 'none' : 'inline-flex';
        if (masquee) pop.style.display = 'none';
        const ancienBouton = document.getElementById('fz-horloge-reshow');
        if (ancienBouton) ancienBouton.remove();

        appliquerTaille();
        majAffichage();
        positionnerElements();
        ajusterProfondeur();
    }

    if (!document.body) return;

    document.addEventListener('click', () => {
        const pop = document.getElementById(POPOVER_ID);
        if (pop) pop.style.display = 'none';
    });

    window.addEventListener('resize', positionnerElements);
    window.addEventListener('scroll', positionnerElements, { passive: true });
    setInterval(() => { majAffichage(); ajusterProfondeur(); }, 250);
    // Réaction immédiate quand on déploie / referme le bandeau.
    for (const evt of ['click', 'touchend', 'pointerup']) {
        document.addEventListener(evt, () => {
            for (const d of [0, 80, 250, 500]) setTimeout(ajusterProfondeur, d);
        }, true);
    }

    let timer;
    const observer = new MutationObserver(mutations => {
        const uniquementInterne = mutations.every(m => {
            const target = m.target;
            if (!target || !target.closest) return false;
            return Boolean(
                target.closest('#' + WIDGET_ID) ||
                target.closest('#' + POPOVER_ID) ||
                target.closest('#' + MENU_ID)
            );
        });
        if (uniquementInterne) return;

        clearTimeout(timer);
        timer = setTimeout(synchroniser, 120);
    });

    observer.observe(document.body, { childList: true, subtree: true });
    synchroniser();

}); // fin MODULE HORLOGE

/* ════════════════════════════════════════════════════════════════════════════
   MODULE AJUSTER-TABLEAU-MEMBRES — Page Membres : le tableau tient dans la largeur du téléphone
   ════════════════════════════════════════════════════════════════════════════ */
lancer('AJUSTER-TABLEAU-MEMBRES', function () {
  "use strict";
  if (location.pathname !== '/alliance.php' || location.search.indexOf('Membres') < 0) return;

  /* ---- Téléphone : le tableau des membres tient dans la largeur, sans masquer de colonne ---- */
  function ajuster(){
      var table = document.getElementById("tabMembresAlliance");
      if (!table) return;
      if (!document.getElementById("fz_styleCompactMembres")){
          var st = document.createElement("style");
          st.id = "fz_styleCompactMembres";
          st.textContent = "#tabMembresAlliance.fz_compact{width:100%!important;max-width:100%;table-layout:auto}"
              + "#tabMembresAlliance.fz_compact th,#tabMembresAlliance.fz_compact td{padding:2px 3px!important;font-size:12px!important}";
          document.head.appendChild(st);
      }
      table.style.zoom = "";
      table.classList.remove("fz_compact");
      if (location.hash === "#chasseurs") return;     // la page Chasseurs a son propre réglage : on ne réduit rien
      if (!window.matchMedia("(max-width:700px)").matches) return;
      table.classList.add("fz_compact");
      var parent = table.parentElement;
      if (parent){ parent.style.maxWidth = "100%"; parent.style.overflowX = "auto"; }
      var vue = Math.min(document.documentElement.clientWidth, window.innerWidth,
          window.visualViewport ? window.visualViewport.width : 99999, window.screen && screen.width ? screen.width : 99999);
      var gauche = Math.max(0, table.getBoundingClientRect().left);
      var dispo = vue - gauche - 4;
      if (parent && parent.clientWidth) dispo = Math.min(dispo, parent.clientWidth);
      var large = table.scrollWidth;
      if (dispo > 0 && large > dispo + 1) table.style.zoom = String(Math.max(0.4, dispo / large));
  }

  let minuteur = 0;
  const planifier = () => { clearTimeout(minuteur); minuteur = setTimeout(ajuster, 200); };
  new MutationObserver(planifier).observe(document.body, { childList: true, subtree: true });
  window.addEventListener('resize', planifier);
  window.addEventListener('orientationchange', planifier);
  window.addEventListener('hashchange', planifier);
  ajuster();
}); // fin MODULE AJUSTER-TABLEAU-MEMBRES

/* ════════════════════════════════════════════════════════════════════════════
   MODULE REPLIER-COLONIES — Profil d'un joueur : colonies repliées derrière un bouton
   ════════════════════════════════════════════════════════════════════════════ */
lancer('REPLIER-COLONIES', function () {
    "use strict";
    if (!/Membre\.php/i.test(location.pathname)) return;

    const SEUIL_COLONIES = 1; // Mettre 20 pour n'activer que sur les gros comptes
    fzInjecterThemeFenetres();

    function preparerRepliColonies() {
        const infoBoite = Array.from(document.querySelectorAll('#centre > center > .boite_membre'))
            .find(b => /informations/i.test(b.querySelector('h4')?.textContent || ''));

        if (!infoBoite || infoBoite.dataset.fzColoniesPrep === '1') return;

        const colonyRows = Array.from(infoBoite.querySelectorAll('table tr')).filter(tr => {
            const tds = tr.querySelectorAll('td');
            if (tds.length < 2) return false;
            const firstEmpty = (tds[0].textContent || '').trim() === '';
            const link = tds[1].querySelector('a[href*="Membre.php?Pseudo="]');
            return firstEmpty && !!link;
        });

        if (colonyRows.length < SEUIL_COLONIES) return;

        infoBoite.dataset.fzColoniesPrep = '1';

        const toggleRow = document.createElement('tr');
        toggleRow.className = 'fz-toggle-colonies-row';

        const tdLeft = document.createElement('td');
        tdLeft.style.textAlign = 'right';
        tdLeft.textContent = 'Colonies :';

        const tdRight = document.createElement('td');
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'fz-bouton';
        btn.style.cursor = 'pointer';

        let collapsed = true;

        const applyState = () => {
            for (const tr of colonyRows) {
                tr.style.display = collapsed ? 'none' : '';
            }
            btn.textContent = collapsed
                ? `Afficher les ${colonyRows.length} colonies`
                : `Masquer les ${colonyRows.length} colonies`;
        };

        btn.addEventListener('click', () => {
            collapsed = !collapsed;
            applyState();
        });

        tdRight.appendChild(btn);
        toggleRow.append(tdLeft, tdRight);
        colonyRows[0].before(toggleRow);

        applyState();
    }

    preparerRepliColonies();
    setTimeout(preparerRepliColonies, 400);
    setTimeout(preparerRepliColonies, 1500);

    const centre = document.querySelector('#centre');
    if (centre) {
        const observer = new MutationObserver(() => preparerRepliColonies());
        observer.observe(centre, { childList: true, subtree: true });
    }
}); // fin MODULE REPLIER-COLONIES

/* ════════════════════════════════════════════════════════════════════════════
   MODULE ANALYSE-RC — Analyse des rapports de combat et bilan TdC
   ════════════════════════════════════════════════════════════════════════════ */
lancer('ANALYSE-RC', function () {
'use strict';
const NOM_SCRIPT = 'Boîte à outils - Analyse (RC et Bilan TdC)';
const VERSION_SCRIPT = '1.23.0';
function lancer(nom, fonction) {
    try { fonction(); }
    catch (e) { console.error('[' + NOM_SCRIPT + '] ' + nom + ' :', e); }
}
class Configuration {
    static estActif() { return true; }
    static lancer(nom, module) { lancer(nom, () => module.init()); }
}

class Commun {
    static get page() { return location.pathname.split("/").filter(Boolean).pop()?.toLowerCase() || ""; }
    static NIVEAU_MAX_DEFAUT = 55;
    static NIVEAU_MAX_CLE = 'fz_rc_niveau_max';
    static niveauMaxValide(n) { return Number.isSafeInteger(n) && n >= 10 && n <= 100; }
    static lireNiveauMax() {
        try {
            const valeur = localStorage.getItem(this.NIVEAU_MAX_CLE);
            if (valeur !== null && this.niveauMaxValide(Number(valeur))) return Number(valeur);
        } catch (e) { /* stockage indisponible */ }
        return this.NIVEAU_MAX_DEFAUT;
    }
    static NIVEAU_MAX = this.lireNiveauMax();
    static NOMS = Object.freeze(['Jeune Soldate Naine', 'Soldate Naine', 'Naine d’Élite', 'Jeune Soldate', 'Soldate', 'Concierge', 'Concierge d’Élite', 'Artilleuse', 'Artilleuse d’Élite', 'Soldate d’Élite', 'Tank', 'Tank d’Élite', 'Tueuse', 'Tueuse d’Élite']);
    static NOMS_PLURIELS = Object.freeze(['Jeunes Soldates Naines', 'Soldates Naines', 'Naines d’Élites', 'Jeunes Soldates', 'Soldates', 'Concierges', 'Concierges d’Élites', 'Artilleuses', 'Artilleuses d’Élites', 'Soldates d’Élites', 'Tanks', 'Tanks d’Élites', 'Tueuses', 'Tueuses d’Élites']);
    static ALIAS = Object.freeze([
        ['jeune soldate naine', 'jeunes soldates naines', 'jsn'], ['soldate naine', 'soldates naines', 'sn'], ["naine d'elite", "naines d'elite", 'ne'],
        ['jeune soldate', 'jeunes soldates', 'js'], ['soldate', 'soldates', 's'], ['concierge', 'concierges', 'c'],
        ["concierge d'elite", "concierges d'elite", 'ce'], ['artilleuse', 'artilleuses', 'a'], ["artilleuse d'elite", "artilleuses d'elite", 'ae'],
        ["soldate d'elite", "soldates d'elite", 'se'], ['tank', 'tanks', 'tk'], ["tank d'elite", "tanks d'elite", 'tke'],
        ['tueuse', 'tueuses', 'tu'], ["tueuse d'elite", "tueuses d'elite", 'tue']
    ]);
    static INDEX_UNITES = new Map(this.ALIAS.flatMap((items, i) => items.map(a => [a, i])));
    static fmt(n) { return Number.isFinite(n) ? Math.round(n).toLocaleString('fr-FR') : '—'; }
    static somme(a) { return a.reduce((s, v) => s + v, 0); }
    static norm(s) { return String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[’‘]/g, "'").toLowerCase().replace(/\s+/g, ' ').trim(); }
    static echapper(s) { return String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }
    static indexUnite(libelle) {
        const s = this.norm(libelle).replace(/\.$/, '').replace(/d'\s*elites\b/g, "d'elite");
        return this.INDEX_UNITES.get(s) ?? -1;
    }
    static armee(texte) {
        const resultat = Array(this.NOMS.length).fill(0), inconnues = [];
        for (const morceau of texte.replace(/\.$/, '').split(/\s*,\s*/)) {
            const m = morceau.trim().match(/^([\d\s\u00a0\u202f]+)\s+(.+)$/);
            if (!m) { if (morceau.trim()) inconnues.push(morceau.trim()); continue; }
            const i = this.indexUnite(m[2]);
            if (i < 0) inconnues.push(morceau.trim()); else resultat[i] += this.nombre(m[1]);
        }
        return { unites: resultat, inconnues };
    }
    static retirerPerte(unites, pertes) {
        const a = unites.slice();
        let reste = pertes;
        for (let i = 0; i < a.length && reste > 0; i++) {
            const n = Math.min(a[i], reste);
            a[i] -= n; reste -= n;
        }
        return { unites: a, excedent: reste };
    }
    static nettoyer(texte) {
        let s = String(texte || '');
        if (/<(?:br|div|p|td|tr|table|span|a)\b/i.test(s)) {
            const doc = new DOMParser().parseFromString(s, 'text/html');
            doc.querySelectorAll('br').forEach((e) => e.replaceWith('\n'));
            doc.querySelectorAll('tr,p,div').forEach((e) => e.append('\n'));
            s = doc.body.textContent || '';
        }
        return s.replace(/\[([^\]]+)\]\(https?:\/\/[^)]+\)/g, '$1').replace(/\*\*/g, '').replace(/<br\s*\/?\s*>/gi, '\n').replace(/\r/g, '\n').replace(/[\u00a0\u202f]/g, ' ');
    }
    static lireDate(texte) {
        const re = /(\d{1,2})[/.](\d{1,2})[/.](\d{2,4})[^\d]{0,12}?(\d{1,2})\s*[h:]\s*(\d{2})/g;
        let m, dernier = null;
        while ((m = re.exec(String(texte || '')))) dernier = m;
        if (!dernier) return null;
        const annee = Number(dernier[3]) < 100 ? 2000 + Number(dernier[3]) : Number(dernier[3]);
        const [jour, mois, heure, minute] = [dernier[1], dernier[2], dernier[4], dernier[5]].map(Number);
        const ms = Date.UTC(annee, mois - 1, jour, heure, minute);
        const d = new Date(ms);
        if (d.getUTCFullYear() !== annee || d.getUTCMonth() !== mois - 1 || d.getUTCDate() !== jour || d.getUTCHours() !== heure || d.getUTCMinutes() !== minute) return null;
        return { ms, texte: `${String(jour).padStart(2, '0')}/${String(mois).padStart(2, '0')}/${annee} ${String(heure).padStart(2, '0')}:${String(minute).padStart(2, '0')}` };
    }
    static UNITES = FZ_UNITES;
    static nombre(texte) { return parseInt(String(texte ?? '').replace(/\D/g, ''), 10) || 0; }
    static pseudo = '';
    static alliance = '';
    static initialiser() {
        this.pseudo = document.getElementById('pseudo')?.textContent.trim() ?? '';
        this.alliance = document.getElementById('tag_alliance')?.textContent.trim() ?? '';
    }
    static get comptePlus() { return document.querySelector('#menuComptePlus a.boutonStatJoueur')?.textContent.trim() === 'Stat'; }
    static mutationConcerne(mutations, selecteur) {
        return mutations.some(m => {
            if (m.target.nodeType === 1 && m.target.closest(selecteur)) return true;
            return [...m.addedNodes, ...m.removedNodes].some(n => n.nodeType === 1 && (n.matches(selecteur) || n.querySelector(selecteur)));
        });
    }
    static attaqueAutorisee(attaquant, cible) { return cible * 2 >= attaquant && cible < attaquant * 3; }

    static sommeStat(unites, coefficients) { return unites.reduce((total, effectif, index) => total + effectif * coefficients[index], 0); }
    static appliquerNiveau(base, niveau) {
        return Number.isFinite(niveau) ? base + Math.round(base * niveau / 10) : base;
    }
    static appliquerProtection(base, bouclier, lieu = 0, niveauLieu = null) {
        let vie = this.appliquerNiveau(base, bouclier);
        if (Number.isFinite(niveauLieu)) {
            if (lieu === 1) vie += Math.round(base * ((niveauLieu + 2) / 20));
            else if (lieu === 2) vie += Math.round(base * (((niveauLieu + 2) * 3) / 20));
        }
        return vie;
    }
    static statTotale(unites, coefficients, niveau) {
        return this.appliquerNiveau(this.sommeStat(unites, coefficients), niveau);
    }
    static vieTotale(unites, bouclier, lieu = 0, niveauLieu = null) {
        return this.appliquerProtection(this.sommeStat(unites, this.UNITES.VIE), bouclier, lieu, niveauLieu);
    }
    static lieuCourt(lieu) {
        return {'fourmiliere': 'Dôme', 'loge imperiale': 'Loge', 'terrain de chasse': 'TdC'}[this.norm(lieu)] || lieu;
    }
}

class SourceDonnees {
    static get estForum() { return location.pathname === '/alliance.php' && new URLSearchParams(location.search).has('forum_menu'); }
    static get estMessagerie() { return location.pathname === '/messagerie.php'; }
    static get pageDisponible() { return this.estForum || this.estMessagerie; }
    static page() { if (this.estForum) return this.texteForum(); if (this.estMessagerie) return this.texteMessages(); return ''; }
    static texteMessages() { const rapports = [...document.querySelectorAll('#table_liste_conversations tr[id^="message_"] .contenuJoueur')].filter((element) => { const ligne = element.closest('tr[id^="message_"]'); return ligne && element.getClientRects().length > 0 && getComputedStyle(element).visibility !== 'hidden'; }).map((element) => { const copie = element.cloneNode(true); copie.querySelectorAll('br').forEach((br) => br.replaceWith('\n')); let ligne = element.closest('tr[id^="message_"]'); let date = null; for (let i = 0; ligne && i < 3 && !date; i++, ligne = ligne.previousElementSibling) { const meta = ligne.cloneNode(true); meta.querySelectorAll('.contenuJoueur').forEach((n) => n.remove()); date = Commun.lireDate(meta.textContent); } return (date ? date.texte + '\n' : '') + (copie.textContent || ''); }).filter((texte) => /Troupes en attaque\s*:/i.test(texte) && /Troupes en d[eé]fense\s*:/i.test(texte)); return rapports.join('\n\n'); }
    static texteForum() { const root = document.getElementById('forum'); if (!root) return ''; const out = []; var BLOCK = /^(DIV|P|LI|UL|OL|TR|TABLE|TBODY|H[1-6]|SECTION|ARTICLE|BLOCKQUOTE|FORM|TD|TH)$/; (function walk(n) { if (n.nodeType === 3) { out.push(n.nodeValue); return; } if (n.nodeType !== 1) return; if (n.id === 'tdc-panel' || n.id === 'fz_boutonBilanTdC') return; var tag = n.tagName; if (tag === 'SCRIPT' || tag === 'STYLE' || tag === 'NOSCRIPT' || tag === 'TEXTAREA' || tag === 'SELECT') return; if (tag === 'BR') { out.push('\n'); return; } if (tag === 'A' && /Membre\.php\?Pseudo=/i.test(n.getAttribute('href') || '')) { out.push('\n[' + n.textContent.trim() + '](x)'); return; } var block = BLOCK.test(tag); if (block) out.push('\n'); for (var c = n.firstChild; c; c = c.nextSibling) walk(c); if (block) out.push('\n'); })(root); return out.join(''); }
    static moisIndex(texte) { const mois = Commun.norm(texte).replace(/\./g, ''); if (mois.startsWith('juin')) return 5; if (mois.startsWith('juil')) return 6; return ['jan', 'fev', 'mar', 'avr', 'mai', 'juin', 'juil', 'aou', 'sep', 'oct', 'nov', 'dec'].indexOf(mois.slice(0, 3)); }
    static dateForum(texte, now = new Date()) { const s = Commun.norm(texte); const relatif = s.match(/^(hier|aujourd'hui)\s+a\s+(\d{1,2})h(\d{2})$/); if (relatif) { const date = new Date(now); if (relatif[1] === 'hier') date.setDate(date.getDate() - 1); date.setHours(+relatif[2], +relatif[3], 0, 0); return date; } const m = s.match(/^(\d{1,2})\s+([a-z.]+)(?:\s+(\d{4}))?\s+a\s+(\d{1,2})h(\d{2})$/); if (!m) return null; const mois = this.moisIndex(m[2]); if (mois < 0 || +m[4] > 23 || +m[5] > 59) return null; let annee = m[3] ? +m[3] : now.getFullYear(); let date = new Date(annee, mois, +m[1], +m[4], +m[5]); if (!m[3] && date.getTime() > now.getTime() + 86400000) date = new Date(--annee, mois, +m[1], +m[4], +m[5]); if (date.getMonth() !== mois || date.getDate() !== +m[1]) return null; return date; }
    static blocsAuteur(lignes, auteur, date) { const blocs = []; let bloc = { auteurPost: auteur, auteur, datePost: date, date, lignes: [] }; for (let i = 0; i < lignes.length; i++) { const ligne = lignes[i].trim().replace(/^Modifier\s*/, '').trim(); if (!ligne) continue; const pseudo = ligne.replace(/^\[([^\]]+)\]\([^)]*\)$/, '$1'); const dateSuivante = this.dateForum(lignes[i + 1] || '', date || new Date()); if (/^[\p{L}\p{N}_.-]+$/u.test(pseudo) && dateSuivante) { if (bloc.lignes.length) blocs.push(bloc); bloc = { auteurPost: auteur, auteur: pseudo, datePost: date, date: dateSuivante, lignes: [] }; i++; } else { bloc.lignes.push(ligne); } } if (bloc.lignes.length) blocs.push(bloc); return blocs; }
    static contexte() { return JSON.stringify([location.href, this.page()]); }
    static postsForum(texte, now = new Date()) { const lignes = texte.replace(/\r/g, '').split('\n').map(l => l.replace(/[\u00a0\u202f]/g, ' ').trim()).filter(Boolean); const posts = []; let post = null; for (let i = 0; i < lignes.length; i++) { const m = lignes[i].match(/^\[([^\]]+)\]\([^)]*\)(.*)$/); if (m) { let reste = m[2].trim(), tag = ''; const tm = reste.match(/^\(([^)]+)\)/); if (tm) { tag = tm[1].trim(); reste = reste.slice(tm[0].length).trim(); } let j = i + 1; if (!tag && !reste && /^\([^)]+\)$/.test(lignes[j] || '')) { tag = lignes[j].slice(1, -1).trim(); j++; } const date = this.dateForum(reste || lignes[j] || '', now); if (date) { post = { author: m[1], tag, date, lines: [] }; posts.push(post); i = reste ? i : j; continue; } if (post) { const texte = (m[1] + m[2]).trim(); if (post.lines.length) post.lines[post.lines.length - 1] += ' ' + texte; else post.lines.push(texte); } } else if (post && lignes[i] !== 'Corbeille') { post.lines.push(lignes[i]); } } return posts; }
    static contenusForum(texte, now = new Date()) { const posts = this.postsForum(texte, now); return posts.flatMap(p => this.blocsAuteur(p.lines, p.author, p.date).map(b => ({ author: b.auteur, authorPost: p.author, date: b.date, datePost: p.date, tag: b.auteur === p.author ? p.tag : '', tagPost: p.tag, lines: b.lignes }))); }
    static dateCivile(date) {
        return Date.UTC(date.getFullYear(), date.getMonth(), date.getDate(), date.getHours(), date.getMinutes(), date.getSeconds(), date.getMilliseconds());
    }
    static dateDepuisPublication(publication, heure, relatif = null) {
        if (!Number.isFinite(publication) || !Number.isInteger(heure) || heure < 0 || heure >= 86400000) return null;
        const d = new Date(publication);
        let ms = Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()) + heure;
        if (relatif !== null) ms += relatif * 86400000;
        else if (ms > publication) ms -= 86400000;
        if (ms > publication) return null;
        const date = new Date(ms);
        return {ms, texte: date.toLocaleDateString('fr-FR', {timeZone:'UTC'}) + ' ' + date.toLocaleTimeString('fr-FR', {timeZone:'UTC',hour:'2-digit',minute:'2-digit'})};
    }
}

class InterfaceGraphique {
    static init() {
        fzInjecterThemeFenetres();
        if (document.getElementById('fz-style-commun')) return;
        const style = document.createElement('style');
        style.id = 'fz-style-commun';
        style.textContent = `
            #fz-secours-analyse { position: fixed; top: 10px; right: 10px; z-index: 2147483645; background: #EFE3B8; color: #000; border: 1px solid #A8945A; border-radius: 8px; padding: 6px 10px; font: 700 12px/1.2 Verdana,Tahoma,sans-serif; cursor: pointer; box-shadow: none; }
        `;
        document.head.append(style);
    }
    static details(titre, resume, contenu, id = '', classes = '') {
        return `<details${id ? ` id="${id}"` : ''} class="fz-detail${classes ? ` ${classes}` : ''}">
            <summary><strong>${titre}</strong>${resume ? ` — ${resume}` : ''}</summary>
            <div class="fz-interieur">${contenu}</div>
        </details>`;
    }
    static tableau(colonnes, lignes, id = '', classes = '') {
        return `<div class="fz-table-scroll">
            <table${id ? ` id="${id}"` : ''}${classes ? ` class="${classes}"` : ''}>
                <thead><tr>${colonnes.map(c => `<th>${c}</th>`).join('')}</tr></thead>
                <tbody>${lignes.join('')}</tbody>
            </table>
        </div>`;
    }
    static lienRC(r) {
        if (r.volTDC) return 'Vol de TdC';
        return `<a href="#rc-combat-${r.numero}" class="rc-lien-combat" data-numero="${r.numero}">RC ${r.numero}</a>`;
    }
    static referenceCourteRC(r) {
        const esc = Commun.echapper;
        if (!r) return 'Référence indisponible';
        const nom = r.volTDC || r.numero < 0 ? `Vol de TdC chez ${esc(r.cible || '—')}` : this.lienRC(r);
        return `${nom} (${esc(r.date?.texte || 'date inconnue')}${r.dateEstimee ? ' *' : ''})`;
    }
    static referenceRC(r) {
        const esc = Commun.echapper;
        return `${this.lienRC(r)} — ${esc(r.auteur || '—')} [${esc(r.dateAuteur?.texte || '—')}]<br>${esc(r.date?.texte || '—')}${r.dateEstimee ? ' *' : ''}`;
    }
}

class Boutons {
    static elements = new Map(); static observateur = null;
    static icones = {
        fz_boutonRc: ` <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 640"><!--!Font Awesome Free 7.3.1 by @fontawesome - https://fontawesome.com License - https://fontawesome.com/license/free Copyright 2026 Fonticons, Inc.--> <path d="M208.5 192C243.8 192 272.5 163.3 272.5 128C272.5 92.7 243.8 64 208.5 64C173.2 64 144.5 92.7 144.5 128C144.5 163.3 173.2 192 208.5 192zM192.5 544L192.5 448L224.5 448L224.5 544C224.5 561.7 238.8 576 256.5 576C274.2 576 288.5 561.7 288.5 544L288.5 351.8L309.4 385C318.8 400 338.6 404.4 353.5 395C368.4 385.6 372.9 365.8 363.5 350.9L323.6 287.6C298.8 248 255.3 224 208.5 224C161.7 224 118.2 248 93.3 287.6L53.4 351C44 366 48.5 385.7 63.4 395.1C78.3 404.5 98.1 400 107.5 385.1L128.4 351.9L128.4 544.1C128.4 561.8 142.7 576.1 160.4 576.1C178.1 576.1 192.4 561.8 192.4 544.1zM480.5 64L448.5 64C439.7 64 432.5 71.2 432.5 80C432.5 88.8 439.7 96 448.5 96L448.5 196.3C438.9 201.8 432.5 212.2 432.5 224L432.5 256C414.8 256 400.5 270.3 400.5 288L400.5 432C400.5 449.7 414.8 464 432.5 464L448.5 464L448.5 560C448.5 568.8 455.7 576 464.5 576L524 576C534.4 576 542 566.2 539.5 556.1L516.5 464L560.5 464C569.3 464 576.5 456.8 576.5 448L576.5 432C576.5 423.2 569.3 416 560.5 416L512.5 416L512.5 389.3L565.6 371.6C572.1 369.4 576.5 363.3 576.5 356.4L576.5 271.9C576.5 263.1 569.3 255.9 560.5 255.9L544.5 255.9C535.7 255.9 528.5 263.1 528.5 271.9L528.5 327.9L512.5 333.2L512.5 223.9C512.5 212.1 506.1 201.7 496.5 196.2L496.5 79.9C496.5 71.1 489.3 63.9 480.5 63.9z"/></svg> `,
        fz_boutonBilanTdC: ` <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-chart-no-axes-combined preview-icon"><path d="M12 16v5"/><path d="M16 14.639V21"/><path d="M20 10.656V21"/><path d="m22 3-8.646 8.646a.5.5 0 0 1-.708 0L9.354 8.354a.5.5 0 0 0-.707 0L2 15"/><path d="M4 18.463V21"/><path d="M8 14.656V21"/></svg> `,
        fz_boutonChasseurs: ` <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-target preview-icon"><circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="2"/></svg> `,
        fz_boutonHorloge: ` <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-clock preview-icon"> <circle cx="12" cy="12" r="10"/> <path d="M12 6v6l4 2"/></svg> `,
    };
    static icone(id, modele) {
        const dessin = this.icones[id]; const span = document.createElement('span'); if (!dessin) return span;
        const svg = dessin.trim().startsWith('<svg') ? dessin.trim() : '<svg xmlns="http://www.w3.org/2000/svg" ' + 'viewBox="0 0 24 24" fill="black" ' + 'stroke="black" stroke-width="2" ' + 'stroke-linecap="round" stroke-linejoin="round">' + dessin + '</svg>';
        const url = 'data:image/svg+xml;utf8,' + encodeURIComponent(svg);
        span.style.cssText = 'background:#fff!important;' + '-webkit-mask:url("' + url + '") center/contain no-repeat;' + 'mask:url("' + url + '") center/contain no-repeat;' + 'min-width:18px;min-height:18px;';
        span.style.setProperty('background', getComputedStyle(modele).color, 'important');
        return span;
    }
    static ajouter(id, libelle, action = null, href = '#', menu = 'menuAlliance') { this.elements.set(id, { libelle, action, href, menu }); this.initialiser(); this.rendre(); }
    static initialiser() {
        if (this.observateur) return;
        this.observateur = new MutationObserver(mutations => {
            const selecteur = [...new Set([...this.elements.values()].map(d => '#' + d.menu))].join(', ');
            if (selecteur && Commun.mutationConcerne(mutations, selecteur) && !this.complet()) this.rendre();
        });
        this.observateur.observe(document.body, { childList: true, subtree: true });
    }
    static complet() { return [...this.elements.entries()].every(([id, definition]) => { const menu = document.getElementById(definition.menu); const lien = document.getElementById(id); return menu && lien && lien.parentElement?.parentElement === menu; }); }
    static rendre() {
        document.getElementById('fz_BoutonEntree')?.remove();
        document.getElementById('fz_BoutonListe')?.remove();
        document.getElementById('fz-style-menu-outils')?.remove();
        let renduDansMenu = false;
        for (const [id, definition] of this.elements) {
            const menu = document.getElementById(definition.menu);
            if (!menu) continue;
            const modele = definition.menu === 'menuAlliance' ? menu.querySelector('a.boutonMembres, a[href="alliance.php?Membres"]') : menu.querySelector('li > a');
            if (!modele) continue;
            let lien = document.getElementById(id);
            if (!lien) {
                const li = document.createElement('li');
                lien = document.createElement('a');
                lien.id = id;
                lien.href = definition.href;
                lien.className = definition.menu === 'menuAlliance' ? 'boutonMembres' : modele.className;
                const pastille = this.icone(id, modele);
                lien.appendChild(pastille);
                lien.appendChild(document.createTextNode(definition.libelle));
                fzCouleurSprite(modele, pastille);
                li.appendChild(lien);
                menu.appendChild(li);
            }
            if (!lien.dataset.fzActionInstallee) {
                lien.dataset.fzActionInstallee = '1';
                lien.addEventListener('click', (event) => {
                    const action = this.elements.get(id)?.action;
                    if (action) { event.preventDefault(); action(); }
                });
            }
            renduDansMenu = true;
        }
        let secours = document.getElementById('fz-secours-analyse');
        if (!renduDansMenu && document.body) {
            const defPrincipal = this.elements.get('fz_boutonAnalyses');
            if (defPrincipal) {
                if (!secours) {
                    secours = document.createElement('button');
                    secours.type = 'button';
                    secours.id = 'fz-secours-analyse';
                    secours.textContent = defPrincipal.libelle;
                    secours.addEventListener('click', () => defPrincipal.action?.());
                    document.body.appendChild(secours);
                }
            }
        } else if (secours) {
            secours.remove();
        }
    }
}

class AffichageRC {
    static corps(details) {
        return [...details.children].find(e => e.tagName !== 'SUMMARY');
    }
    static rendre(details, rendre) {
        const corps = this.corps(details);
        if (!corps) throw new Error('Contenu du RC introuvable.');
        rendre(corps);
    }
    static resume(corps, titre, lignes) {
        const dl = document.createElement('dl');
        dl.className = 'rc-resume-bilan';
        for (const [cle, valeur] of [['Niveaux', titre], ...lignes]) {
            const dt = document.createElement('dt'); dt.textContent = cle;
            const dd = document.createElement('dd'); dd.textContent = valeur;
            dl.append(dt, dd);
        }
        corps.append(dl);
        return dl;
    }
    static ouvrir(details) { if (details) details.open = true; }
    static positionner(details) { details.scrollIntoView({block: 'start'}); }
}

class CalculArmee {
    static sommeUnites(unites) {
        return unites.reduce((acc, v) => acc + Math.ceil(v), 0);
    }
    static consommation(unites, lieu) {
        return Commun.sommeStat(unites, Commun.UNITES.COUT) * 0.05 * lieu;
    }
}

class CalculLevels {
    static facteursRiposte(r) {
        const att = r.tours?.find(t => t.camp === 'att');
        const def = r.tours?.find(t => t.camp === 'def');
        if (!att || !def || !r.d?.length || !r.d.every(n => Number.isSafeInteger(n) && n >= 0) || !Number.isSafeInteger(def.base)) return [];
        const coefficients = Commun.UNITES.DEF;
        let min = 0n, max = 0n;
        for (let i = 0; i < r.d.length; i++) {
            min += BigInt(Math.max(0, r.d[i] - 1)) * BigInt(coefficients[i]);
            max += BigInt(r.d[i]) * BigInt(coefficients[i]);
        }
        const facteurs = att.pertes >= Commun.somme(r.d) ? [1, 3, 10] : [10];
        if (def.base === 0) return max === 0n ? facteurs : [];
        const lo = BigInt(def.base - 1) * 10n, hi = BigInt(def.base) * 10n;
        return facteurs.filter(f => max * BigInt(f) > lo && min * BigInt(f) < hi);
    }
    static armesCompatibles(r, camp) {
        const tours = r.tours?.filter(t => t.camp === camp) ?? [];
        const unites = camp === 'att' ? r.a : r.d;
        const coefficients = camp === 'att' ? Commun.UNITES.ATT : Commun.UNITES.DEF;
        if (!tours.length || !unites?.length || !unites.every(n => Number.isSafeInteger(n) && n >= 0)) return null;
        const facteurs = camp === 'def' ? this.facteursRiposte(r).map(BigInt) : [10n];
        let min = 0n, max = 0n;
        for (let i = 0; i < unites.length; i++) {
            min += BigInt(Math.max(0, unites[i] - 1)) * BigInt(coefficients[i]);
            max += BigInt(unites[i]) * BigInt(coefficients[i]);
        }
        const candidats = [];
        for (let A = 0; A <= Commun.NIVEAU_MAX; A++) {
            const niveau = BigInt(A);
            const compatible = tours.every((t, i) => {
                if (!Number.isSafeInteger(t.base) || !Number.isSafeInteger(t.bonus) || t.base < 0 || t.bonus < 0) return false;
                if (t.base === 0) return t.bonus === 0 && (i > 0 || max === 0n);
                let lo = BigInt(t.base - 1) * 10n, hi = BigInt(t.base) * 10n;
                const compatible = (bas, haut) => {
                    if (haut <= bas) return false;
                    if (A === 0) return t.bonus === 0;
                    if (t.bonus === 0) return false;
                    return niveau * haut > BigInt(t.bonus - 1) * 100n && niveau * bas < BigInt(t.bonus) * 100n;
                };
                if (i > 0) return compatible(lo, hi);
                return facteurs.some(f => compatible(min * f > lo ? min * f : lo, max * f < hi ? max * f : hi));
            });
            if (compatible) candidats.push(A);
        }
        return candidats.length ? candidats : null;
    }
    static bonusCompatibles(r, camp) {
        const resultat = {bouclier: null, boucliers: [], lieu: [], observation: '', fiabilite: null};
        const attaque = r.tours?.find(t => t.camp === (camp === 'att' ? 'def' : 'att'));
        const avant = camp === 'att' ? r.a : r.d;
        if (!attaque || !avant?.some(n => n > 0) || !attaque.pertes) {
            resultat.observation = 'Aucune perte au premier tour';
            return resultat;
        }
        if (attaque.pertes >= Commun.somme(avant)) {
            resultat.observation = 'Destruction totale au premier tour';
            return resultat;
        }
        if (![attaque.base, attaque.bonus, attaque.pertes, ...avant].every(n => Number.isSafeInteger(n) && n >= 0)) return resultat;
        const apres = Commun.retirerPerte(avant, attaque.pertes).unites;
        const pivot = apres.findIndex(n => n > 0);
        if (pivot < 0) return resultat;
        const V = Commun.UNITES.VIE;
        let min = 0n, max = 0n;
        let perdue = 0;
        for (let i = 0; i <= pivot; i++) {
            const delta = avant[i] - apres[i];
            if (!avant[i]) continue;
            perdue += delta * V[i];
            min += BigInt(Math.max(0, delta - 1)) * BigInt(V[i]);
            max += BigInt(delta + (i === pivot ? 1 : 0)) * BigInt(V[i]);
        }
        resultat.fiabilite = perdue / V[pivot];
        resultat.fragile = resultat.fiabilite < 100;

        if (resultat.fragile) {
            resultat.observation = `Pertes insuffisantes (${resultat.fiabilite.toFixed(2)} / 100)`;
            return resultat;
        }
        const bas = 20n * (BigInt(Math.max(0, attaque.base - 1)) + BigInt(Math.max(0, attaque.bonus - 1)));
        const haut = 20n * (BigInt(attaque.base) + BigInt(attaque.bonus));
        const compatible = p => haut >= min * BigInt(p) && bas <= max * BigInt(p);
        const lieu = camp === 'att' || r.lieu === 'Terrain de chasse' ? 0 : r.lieu === 'Fourmilière' ? 1 : r.lieu === 'Loge impériale' ? 3 : null;
        if (lieu === null) { resultat.observation = 'Lieu non reconnu'; return resultat; }
        for (let b = 0; b <= Commun.NIVEAU_MAX; b++) {
            if (!lieu) {
                if (compatible(20 + 2 * b)) resultat.boucliers.push(b);
            } else {
                for (let niveau = 0; niveau <= Commun.NIVEAU_MAX; niveau++) {
                    if (compatible(20 + 2 * b + (niveau + 2) * lieu)) resultat.lieu.push([b, niveau]);
                }
            }
        }
        if (!lieu) {
            if (resultat.boucliers.length === 1) resultat.bouclier = resultat.boucliers[0];
            else resultat.observation = resultat.boucliers.length ? `Boucliers compatibles : ${resultat.boucliers.join(', ')}` : 'Aucun bouclier compatible';
        } else if (!resultat.lieu.length) resultat.observation = 'Aucun couple compatible';
        return resultat;
    }
    static calculer(r, camp) {
        const structure = r.tours?.length && r.tours.every((t, i) => t.camp === (i % 2 ? 'def' : 'att'));
        const protection = structure ? this.bonusCompatibles(r, camp) : {bouclier: null, boucliers: [], lieu: [], observation: 'Structure du RC indéterminée', fiabilite: null};
        const A = structure ? this.armesCompatibles(r, camp) : null;
        const BD = camp === 'def' && r.lieu === 'Fourmilière' && protection.lieu.length ? protection.lieu : null;
        const BL = camp === 'def' && r.lieu === 'Loge impériale' && protection.lieu.length ? protection.lieu : null;
        const couples = BD || BL;
        const distincts = (paires, i) => paires ? [...new Set(paires.map(p => p[i]))].sort((a, b) => a - b) : null;
        const B = couples ? distincts(couples, 0) : protection.boucliers.length ? protection.boucliers : null;
        r.defenses[camp] = protection;
        r.armes[camp] = A?.length === 1 ? A[0] : null;
        return {A, B, D: distincts(BD, 1), L: distincts(BL, 1), BD, BL};
    }
    static afficher(valeurs) {
        if (!valeurs?.length) return '?';
        if (valeurs.length === 1) return String(valeurs[0]);
        return valeurs.every((v, i) => !i || v === valeurs[i - 1] + 1) ? `${valeurs[0]}–${valeurs.at(-1)}` : valeurs.join('/');
    }
}

class Analyses {
    static fond = null; static panneau = null; static onglets = null; static contenu = null; static modules = new Map(); static actif = null; static dernierContexte = null;
    static init() {
        InterfaceGraphique.init();
        const style = document.createElement('style');
        style.textContent = `
            #fz-analyses-onglets { display: flex; flex-wrap: wrap; justify-content: center; gap: var(--fz-espacement); padding: 0 var(--fz-padding) var(--fz-padding); flex-shrink: 0; }
            #fz-analyses-onglets button { flex: 1 1 130px; min-width: 0; }
            #fz-analyses-onglets button.actif { background: var(--fz-gradient-succes); color: #16220b; box-shadow: var(--fz-ombre-creuse); }
            #fz-analyses-contenu > [hidden] { display: none !important; }
            #fz-analyses-contenu { flex: 1 1 auto; display: flex; flex-direction: column; min-height: 0; overflow: hidden; }
            #fz-analyses-contenu > section, #fz-analyses-contenu > div { flex: 1 1 auto; display: flex; flex-direction: column; min-height: 0; overflow: hidden; }
            #fz-analyses-version { display: block; flex-shrink: 0; width: 100%; text-align: center; font-size: 10px; line-height: 12px; margin: 2px 0 4px; padding: 0; color: var(--fz-texte-secondaire); }
        `;
        document.head.append(style);
        this.fond = document.createElement('div');
        this.fond.id = 'fz-analyses-fond';
        this.fond.className = 'fz-fond';
        this.fond.hidden = true;
        this.panneau = document.createElement('section');
        this.panneau.id = 'fz-analyses';
        this.panneau.className = 'fz-panneau';
        this.panneau.hidden = true;
        this.panneau.innerHTML = `
            <div class="fz-entete">
                <strong class="fz-titre">Analyses</strong>
                <button type="button" id="fz-analyses-fermer" class="fz-bouton fz-fermer">Fermer</button>
            </div>
            <div id="fz-analyses-onglets"></div>
            <div id="fz-analyses-contenu"></div>
            <span id="fz-analyses-version">v${VERSION_SCRIPT}</span>
        `;
        document.body.append(this.fond, this.panneau);
        this.onglets = this.panneau.querySelector('#fz-analyses-onglets');
        this.contenu = this.panneau.querySelector('#fz-analyses-contenu');
        this.panneau.querySelector('#fz-analyses-fermer').onclick = () => this.fermer();
        Boutons.icones.fz_boutonAnalyses = Boutons.icones.fz_boutonBilanTdC;
        Boutons.ajouter('fz_boutonAnalyses', 'Analyse', () => this.ouvrir());
    }
    static enregistrer(id, libelle, ouvrir, reinitialiser = null) { this.modules.set(id, { libelle, ouvrir, reinitialiser }); const bouton = document.createElement('button'); bouton.type = 'button'; bouton.className = 'fz-bouton'; bouton.dataset.module = id; bouton.textContent = libelle; bouton.onclick = () => this.selectionner(id); this.onglets.append(bouton); }
    static ouvrir() { const contexte = SourceDonnees.contexte(); if (this.dernierContexte !== contexte) { for (const module of this.modules.values()) module.reinitialiser?.(); this.dernierContexte = contexte; } this.fond.hidden = false; this.panneau.hidden = false; const id = (this.modules.has(this.actif) ? this.actif : null) || (SourceDonnees.estForum && this.modules.has('tdc') ? 'tdc' : 'rc'); this.selectionner(id); }
    static fermer() { this.panneau.hidden = true; this.fond.hidden = true; }
    static selectionner(id) { const module = this.modules.get(id); if (!module) return; this.actif = id; for (const element of this.contenu.children) { element.hidden = true; } for (const bouton of this.onglets.children) { const actif = bouton.dataset.module === id; bouton.classList.toggle('actif', actif); bouton.setAttribute('aria-pressed', actif); } module.ouvrir(); }
}

class AnalyseRc {
    static init() {
        InterfaceGraphique.init(); const estMessagerie = SourceDonnees.estMessagerie; const NOMS = Commun.NOMS; const VIE = Commun.UNITES.VIE; const ATT = Commun.UNITES.ATT; const DEF = Commun.UNITES.DEF; const fmt = Commun.fmt; const somme = Commun.somme; const nombre = Commun.nombre; const echapper = Commun.echapper; const indexUnite = (libelle) => Commun.indexUnite(libelle); const armee = (texte) => Commun.armee(texte);
        const retirerPerte = Commun.retirerPerte.bind(Commun);
        const stat = Commun.sommeStat;

        const nettoyer = Commun.nettoyer.bind(Commun);
        function decouper(texte) {
            const s = nettoyer(texte)
                .replace(/(?:\bcopy\s*)?\[Afficher les options\]/gi, '')
                .replace(/\b(?:Modifier|Effacer|Non[\s-]*lu|Fourmizzz|ourmizzz)\b/gi, '')
                .replace(/(?:Fourmizzz|ourmizzz)(?=\d)/gi, '')
                .replace(/^\s*copy\s*$/gim, '')
                .replace(/\bVous ataquez\b/gi, 'Vous attaquez')
                .split('\n').map(l => l.trim()).filter(Boolean).join('\n');
            const titreRE = /(?:Vous attaquez\s+(?:la|le|l['’])\s+|[\w.-]+\s+attaque\s+(?:votre|une de vos colonies)|R[ée]bellion\s+(?:r[ée]ussie|[ée]chou[ée]e)\s+contre\s+)/i;
            const departs = [...s.matchAll(/Troupes en attaque\s*:/gi)].map(m => {
                const avant = s.slice(0, m.index);
                const ligne = avant.trimEnd().split('\n').at(-1) || '';
                const hCollee = /(?:^|\s)(?:[01]?\d|2[0-3])h[0-5]\d(?=[\p{L}_.-])/u.exec(ligne);
                const debutTitre = hCollee ? hCollee.index + hCollee[0].length : 0;
                const titre = titreRE.exec(ligne.slice(debutTitre));
                const debutLigne = avant.lastIndexOf(ligne);
                return {debut: titre ? debutLigne + debutTitre + titre.index : m.index, debutLigne: titre ? debutLigne : m.index};
            });
            const blocs = [];
            for (let i = 0; i < departs.length; i++) {
                const {debut, debutLigne} = departs[i];
                const fin = departs[i + 1]?.debutLigne ?? s.length;
                const bloc = s.slice(debut, fin);
                if (!/Troupes en d[eé]fense\s*:/i.test(bloc)) continue;
                const prefixe = s.slice(debutLigne, debut).trim();
                const precedentes = s.slice(0, debutLigne).trimEnd().split('\n');
                const precedente = precedentes.at(-1) || '';
                const entete = prefixe || precedente;
                const h = entete.match(/(\d{1,2})\s*[h:]\s*(\d{2})(?!\d)/);
                let date = Commun.lireDate(entete);
                const avant = prefixe ? precedente : precedentes.at(-2) || '';
                const suffixe = avant.match(/(\d{1,2}[/.]\d{1,2}[/.]\d{2,4})\s*$/);
                if (!date && h && suffixe) date = Commun.lireDate(`${suffixe[1]} ${h[0]}`);
                const horaire = h && (prefixe || /^(?:(?:hier|aujourd[’']hui)\s+)?(?:[\d/.]+\s*(?:à\s*)?)?\d{1,2}[h:]\d{2}$/i.test(entete) || date);
                blocs.push({texte: bloc, date, heureRC: horaire && h && +h[1] < 24 && +h[2] < 60 ? (+h[1] * 60 + +h[2]) * 60000 : null,
                    relatifRC: /\bhier\b/i.test(entete) ? -1 : /aujourd[’']hui/i.test(entete) ? 0 : null});
            }
            return blocs;
        }
        function decouperForum(texte) {
            const formatJourCourt = new Intl.DateTimeFormat('fr-FR', {day:'numeric', month:'short', year:'numeric'});
            const formatJour = new Intl.DateTimeFormat('fr-FR');
            const formatHeure = new Intl.DateTimeFormat('fr-FR', {hour:'2-digit', minute:'2-digit'});
            return SourceDonnees.contenusForum(texte).flatMap(p => {
                const d = p.date;
                const date = d ? {ms: SourceDonnees.dateCivile(d), texte: `${formatJourCourt.format(d)} à ${formatHeure.format(d).replace(':', 'h')}`} : null;
                const blocs = decouper(p.lines.join('\n'));
                const datePost = blocs.length && p.datePost ? {ms: SourceDonnees.dateCivile(p.datePost), texte: `${formatJour.format(p.datePost)} à ${formatHeure.format(p.datePost)}`} : null;
                return blocs.map(b => {
                    if (!b.date && date && Number.isSafeInteger(b.heureRC)) {
                        b.date = SourceDonnees.dateDepuisPublication(date.ms, b.heureRC, b.relatifRC);
                        if (b.date) b.provenanceDateRC = {origine: b.relatifRC != null ? 'date_relative_auteur' : 'jour_publication_selon_heure', references: [date.ms]};
                    } else if (b.date) { b.provenanceDateRC = {origine: 'date_explicite', references: []}; }
                    return {...b, auteurPost: p.authorPost, auteur: p.author, dateAuteur: date,
                        datePublicationPost: datePost ? {...datePost} : null,
                        date: b.date, dateEstimee: !b.date};
                });
            });
        }
        function analyserBloc(bloc, numero) {
            const titre = bloc.split(/\n|Troupes en attaque\s*:/i)[0].trim().replace(/\s+/g, ' ');
            const defense = /^([\w.-]+)\s+attaque\s+(?:votre|une de vos colonies)/i.test(titre);
            const attaquant = defense ? (titre.match(/^([\w.-]+)\s+attaque/i)?.[1] || 'Adversaire') : 'Vous';
            const cible = defense ? 'Vous' : (titre.match(/\b(?:de|contre)\s+([^,:.\n]+(?:\.[\w-]+)?)/i)?.[1]?.trim().replace(/^chasse\s+de\s+/i, '') || 'Adversaire');
            const lieu = /loge imp[eé]riale/i.test(titre) ? 'Loge impériale' : /fourmili[eè]re/i.test(titre) ? 'Fourmilière' : 'Terrain de chasse';
            const occupation = /arm[eé]e d.occupation est d[eé]j[aà] pr[eé]sente/i.test(titre);
            const aTxt = bloc.match(/Troupes en attaque\s*:\s*([^\n]*?)\.(?=\s|\n|$)/i)?.[1];
            const dTxt = bloc.match(/Troupes en d[eé]fense\s*:\s*([^\n]*?)\.(?=\s|\n|$)/i)?.[1];
            if (!aTxt || !dTxt) throw new Error('Composition initiale absente ou incomplète');
            const a = armee(aTxt); const d = armee(dTxt);
            if (a.inconnues.length || d.inconnues.length) throw new Error('Unités non reconnues : ' + [...a.inconnues, ...d.inconnues].join(', '));
            const tours = [];
            const lignes = bloc.split('\n').map((x) => x.trim()).filter(Boolean);
            const reDeg = /(?:Vous infligez|(?:L['’])?ennemie? inflige)\s*([\d ]+)\s*\(\s*\+\s*([\d ]+)\s*\)\s*d[eé]g[aâ]ts[^\n]*?\bet\s+(?:en\s+)?tue(?:z)?\s*([\d ]+)/i;
            for (const ligne of lignes) { const m = ligne.match(reDeg); if (!m) continue; const nous = /^Vous infligez/i.test(ligne); const camp = nous ? (defense ? 'def' : 'att') : (defense ? 'att' : 'def'); tours.push({camp, base: nombre(m[1]), bonus: nombre(m[2]), pertes: nombre(m[3])}); }
            if (!tours.length) throw new Error(/\bd[eé]g[aâ]ts\b/i.test(bloc) ? 'Dégâts mentionnés, aucun tour reconnu' : 'Tours de combat absents du texte');
            const pertesAtt = somme(tours.filter((t) => t.camp === 'def').map((t) => t.pertes));
            const pertesDef = somme(tours.filter((t) => t.camp === 'att').map((t) => t.pertes));
            const finAtt = retirerPerte(a.unites, pertesAtt);
            const finDef = retirerPerte(d.unites, pertesDef);
            const xp = [], xpBrute = [];
            const apresXP = defense ? finDef.unites.slice() : finAtt.unites.slice();
            const reXP = /-\s*([\d ]+)\s+([^\n]+?)\s+sont devenues?\s+des?\s+([^\n.]+)/gi;
            for (const m of bloc.matchAll(reXP)) { const source = indexUnite(m[2].trim()); const dest = indexUnite(m[3].trim()); const quantite = nombre(m[1]); xpBrute.push({ligne: m[0], sourceLibelle: m[2].trim(), destLibelle: m[3].trim(), source, dest, quantite}); if (source >= 0 && dest >= 0) { const applique = Math.min(quantite, apresXP[source]); apresXP[source] -= applique; apresXP[dest] += applique; xp.push({source, dest, quantite, applique}); } }
            const armes = {att: null, def: null};
            const attElimine = somme(finAtt.unites) === 0;
            const defElimine = somme(finDef.unites) === 0;
            const issue = attElimine ? (defense ? 'Défense gagnée' : 'Attaque perdue') : defElimine ? (defense ? 'Défense perdue' : 'Attaque gagnée') : 'Issue indéterminée';
            const rapport = {numero, titre, attaquant, cible, lieu, occupation, defense, a: a.unites, d: d.unites, finAtt: finAtt.unites, finDef: finDef.unites, pertesAtt, pertesDef, exces: finAtt.excedent + finDef.excedent, apresXP, xp, xpBrute, tours, armes, issue};
            rapport.defenses = {};
            rapport.niveaux = {att: CalculLevels.calculer(rapport, 'att'), def: CalculLevels.calculer(rapport, 'def')};
            return rapport;
        }
        // Niveaux déduits, affichés sous chaque rapport de la messagerie (même calcul que l’Analyse RC).
        function niveauxSousRapports() {
            for (const element of document.querySelectorAll('#table_liste_conversations tr[id^="message_"] .contenuJoueur')) {
                if (element.dataset.fzNiveaux) continue;
                const copie = element.cloneNode(true);
                copie.querySelectorAll('br').forEach(br => br.replaceWith('\n'));
                const texte = copie.textContent || '';
                if (!/Troupes en attaque\s*:/i.test(texte)) continue;
                element.dataset.fzNiveaux = '1';
                try {
                    const lignes = decouper(texte).map((bloc, i) => {
                        const r = analyserBloc(bloc.texte ?? bloc, i + 1);
                        const camp = (nom, c) => {
                            const n = r.niveaux[c];
                            return `<b>${nom}</b> : Armes ${CalculLevels.afficher(n.A)}, Bouclier ${CalculLevels.afficher(n.B)}`
                                + (n.D ? `, Dôme ${CalculLevels.afficher(n.D)}` : '') + (n.L ? `, Loge ${CalculLevels.afficher(n.L)}` : '');
                        };
                        const moi = r.defense ? 'def' : 'att';
                        return `${camp('Adversaire', moi === 'att' ? 'def' : 'att')} · ${camp('Vous', moi)}`;
                    });
                    if (!lignes.length) continue;
                    const zone = document.createElement('div');
                    zone.className = 'fz-niveaux-rc';
                    zone.style.cssText = 'margin-top:8px;padding:5px 8px;border:1px solid #bd8d46;border-radius:4px;background:#d7c384;color:#000';
                    zone.innerHTML = lignes.join('<br>') + '<br><small>Estimation · ? = non déterminable</small>';
                    element.after(zone);
                } catch (e) { console.warn('[Analyse RC] niveaux non calculés :', e.message); }
            }
        }
        if (estMessagerie) {
            setTimeout(niveauxSousRapports, 0);
            new MutationObserver(niveauxSousRapports).observe(document.body, {childList: true, subtree: true});
        }
        function afficherArmesRC(r, camp) {
            const v = r.niveaux[camp].A;
            return `<b${v?.length === 1 ? ' class="rc-niveau-compatible"' : ''}>${CalculLevels.afficher(v)}</b>`;
        }
        function afficherDefense(d) { if (d.fragile) return `<span>${echapper(d.observation)}</span>`; if (d.bouclier !== null) return `Bouclier <b>${fmt(d.bouclier)}</b>`; if (d.lieu.length) return `Bouclier / niveau du lieu : <b>${d.lieu.map(c => c.join('/')).join(' · ')}</b>`; return `<span>Non déterminable — ${echapper(d.observation || 'Données insuffisantes')}</span>`; }
        function bilanUnites(r) { const lignes = []; for (let i = 0; i < NOMS.length; i++) { const avA = r.a[i], avD = r.d[i], apA = r.defense ? r.finAtt[i] : r.apresXP[i]; const apD = r.defense ? r.apresXP[i] : r.finDef[i]; if (!avA && !avD && !apA && !apD) continue; lignes.push(`<tr><td>${echapper(NOMS[i])}</td><td>${fmt(avA)}</td><td>${fmt(apA)}</td><td>${fmt(avD)}</td><td>${fmt(apD)}</td></tr>`); } return `<table><thead><tr><th>Unité</th><th>Att. avant</th><th>Att. après XP</th><th>Déf. avant</th><th>Déf. après XP</th></tr></thead><tbody>${lignes.join('')}</tbody></table>`; }
        function caracteristiquesArmee(r, defenses, camp, unites, bouclierImpose = null) {
            const armes = r.armes[camp];
            const protection = defenses[camp];
            const solutions = protection.fragile ? [] : protection.lieu;
            const solutionsCompatibles = bouclierImpose !== null ? solutions.filter(s => s[0] === bouclierImpose) : solutions;
            const solutionRetenue = solutionsCompatibles.length === 1 ? solutionsCompatibles[0] : null;
            const bouclier = protection.bouclier ?? bouclierImpose ?? solutionRetenue?.[0] ?? null;
            const niveauLieu = camp === 'def' ? solutionRetenue?.[1] ?? null : null;
            const lieu = Commun.lieuCourt(r.lieu);
            const nomLieu = camp === 'def' && ['Dôme', 'Loge'].includes(lieu) ? lieu : null;
            const attaqueBase = stat(unites, ATT);
            const vieBase = stat(unites, VIE);
            const defenseBase = stat(unites, DEF);
            const attaque = Commun.appliquerNiveau(attaqueBase, armes);
            const defense = Commun.appliquerNiveau(defenseBase, armes);
            const vie = Commun.appliquerProtection(vieBase, bouclier);
            const idLieu = nomLieu === 'Dôme' ? 1 : nomLieu === 'Loge' ? 2 : 0;
            const vieLieu = idLieu && niveauLieu !== null ? Commun.appliquerProtection(vieBase, bouclier, idLieu, niveauLieu) : null;
            return {armes, bouclier, niveauLieu, nomLieu, attaqueBase, vieBase, defenseBase, attaque, vie, vieLieu, defense};
        }
        function armeeApresCombat(r, camp) { if (camp === (r.defense ? 'def' : 'att')) return r.apresXP; return camp === 'att' ? r.finAtt : r.finDef; }
        function afficherArmeeRestante(r, defenses, camp = null) {
            if (camp === null) { if (r.issue === 'Issue indéterminée') return afficherArmeeRestante(r, defenses, 'att') + afficherArmeeRestante(r, defenses, 'def'); const victoireJoueur = /gagnée/i.test(r.issue); camp = (victoireJoueur ? !r.defense : r.defense) ? 'att' : 'def'; }
            const unites = armeeApresCombat(r, camp);
            const libelle = camp === 'att' ? 'Troupes en attaque' : 'Troupes en défense';
            const elements = unites.flatMap((quantite, i) => quantite > 0 ? [`${fmt(quantite)} ${echapper(quantite === 1 ? NOMS[i] : Commun.NOMS_PLURIELS[i])}`] : []);
            const {armes, bouclier, niveauLieu, nomLieu, attaque, vie, vieLieu, defense} = caracteristiquesArmee(r, defenses, camp, unites);
            const incertain = (valeur, niveau) => niveau === null ? `${fmt(valeur)} <small>(sans bonus non déterminé)</small>` : fmt(valeur);
            return `<div class="rc-armee-restante"> <div><b>${libelle} :</b> ${elements.length ? elements.join(', ') : 'Aucune troupe survivante'}.</div> <div><b>Armes :</b> ${Number.isFinite(armes) ? fmt(armes) : 'Non déterminable'}</div> ${Number.isFinite(bouclier) ? `<div><b>Bouclier :</b> ${fmt(bouclier)}</div>` : ''} ${nomLieu && niveauLieu !== null ? `<div><b>${nomLieu} :</b> ${fmt(niveauLieu)}</div>` : ''} <div><b>Attaque :</b> ${incertain(attaque, Number.isFinite(armes) ? armes : null)}</div> <div><b>Vie :</b> ${fmt(vie)}</div> ${nomLieu && niveauLieu !== null ? `<div><b>Vie en ${nomLieu} :</b> ${fmt(vieLieu)}</div>` : ''} <div><b>Défense :</b> ${incertain(defense, Number.isFinite(armes) ? armes : null)}</div> </div>`;
        }
        function afficherResultats(blocs, texteSource = '') {
            const rapports = [], erreurs = [];
            blocs.forEach((b, i) => {
                try {
                    const r = analyserBloc(b.texte, i + 1);
                    const auteur = b.auteur || Commun.pseudo || 'Vous';
                    if (r.defense) r.cible = auteur; else r.attaquant = auteur;
                    rapports.push({...r, date: b.date, dateEstimee: !!b.dateEstimee, dateAuteur: b.dateAuteur, datePublicationPost: b.datePublicationPost, heureRC: b.heureRC, relatifRC: b.relatifRC, provenanceDateRC: b.provenanceDateRC, auteurPost: b.auteurPost || '', auteur});
                } catch (e) { erreurs.push({numero: i + 1, auteur: b.auteur || 'Auteur inconnu', dateRC: b.date?.texte ?? null, datePost: b.dateAuteur?.texte ?? null, motif: e.message, texte: b.texte}); }
            });
            try { afficherRapports(rapports, erreurs, texteSource); } catch (e) { document.getElementById('rc-resultats').textContent = `Analyse impossible : ${e.message}`; console.error(e); afficherSaisie(true); }
        }
        function texteErreur(e) { return `RC ${e.numero} — ${e.auteur} — Réception : ${e.dateRC ?? 'inconnue'}${e.datePost ? ` (post : ${e.datePost})` : ''} : ${e.motif}`; }
        function cibleForum() { return document.querySelector('#forum > h2')?.textContent.trim().split(/\s+/)[0] || ''; }
        function attribuerPertes(r, cible) {
            const att = Commun.norm(r.attaquant) === Commun.norm(cible);
            const def = Commun.norm(r.cible) === Commun.norm(cible);
            if (!att && !def) return {retenu: false, allies: 0, cible: 0};
            if (r.occupation && def) return {retenu: true, allies: r.pertesAtt + (r.occupationCamp === 'allie' ? r.pertesDef : 0), cible: 0};
            if (r.occupation && att) return {retenu: true, allies: r.occupationCamp === 'allie' ? r.pertesDef : 0, cible: r.pertesAtt};
            return {retenu: true, allies: att ? r.pertesDef : r.pertesAtt, cible: att ? r.pertesAtt : r.pertesDef};
        }
        function bilanCible(rapports, cible) {
            const donnees = [];
            for (const r of rapports) {
                const camp = Commun.norm(r.attaquant) === Commun.norm(cible) ? 'att' : Commun.norm(r.cible) === Commun.norm(cible) ? 'def' : null;
                if (!camp || (camp === 'def' && r.occupation)) continue;
                donnees.push({r, camp, niveaux: r.niveaux[camp]});
            }
            donnees.sort((a, b) => (b.r.date?.ms ?? 0) - (a.r.date?.ms ?? 0) || b.r.numero - a.r.numero);
            return {donnees, rapports};
        }
        function syntheseLevels(b) {
            const dernier = b.donnees.find(d => !d.r.dateEstimee && Number.isFinite(d.r.date?.ms));
            if (!dernier) return 'A? B? D? L?';
            return ['A', 'B', 'D', 'L'].map(type => {
                const v = dernier.niveaux[type];
                const texte = type + CalculLevels.afficher(v);
                return v?.length === 1 ? `<span class="rc-niveau-compatible">${texte}</span>` : texte;
            }).join(' ');
        }
        function afficherBilanLevels(b, corps) {
            const dernier = b.donnees.find(d => !d.r.dateEstimee && Number.isFinite(d.r.date?.ms));
            const resume = AffichageRC.resume(corps, '', [
                ['Qualification', 'Calcul direct, sans rapprochement entre RC'],
                ['Dernier RC daté', dernier ? dernier.r.date.texte : 'Aucun RC daté'],
                ['RC retenus', String(b.donnees.length)]
            ]);
            resume.querySelector('dd').innerHTML = syntheseLevels(b);
            const couples = p => p?.length ? p.map(c => c.join('/')).join(' · ') : '—';
            const cellules = n => ['A', 'B', 'D', 'L'].map(type => `<td${n[type]?.length === 1 ? ' class="rc-niveau-compatible"' : ''}>${CalculLevels.afficher(n[type])}</td>`).join('');
            const lignes = b.donnees.map(({r, camp, niveaux: n}) => `<tr><td>${InterfaceGraphique.referenceCourteRC(r)}</td><td>${echapper(r.date?.texte || 'Inconnue')}</td><td>${camp === 'att' ? 'Attaque' : echapper(Commun.lieuCourt(r.lieu))}</td>${cellules(n)}<td>${couples(n.BD)}</td><td>${couples(n.BL)}</td><td>${echapper(r.defenses[camp].observation || '—')}</td></tr>`).join('');
            corps.insertAdjacentHTML('beforeend', `<p>Chaque ligne est indépendante. Les couples compatibles ne constituent pas une détermination certaine des deux niveaux.</p><div class="rc-table-scroll"><table id="rc-table-bilan-cible"><thead><tr><th>RC</th><th>Combat</th><th>Lieu</th><th>A</th><th>B</th><th>D</th><th>L</th><th>B/D</th><th>B/L</th><th>Observation</th></tr></thead><tbody>${lignes}</tbody></table></div>`);
        }
        function detecterDoublons(rapports) {
            const groupes = new Map();
            for (const r of rapports) {
                r.doublons = [];
                if (!Number.isFinite(r.date?.ms) || r.dateEstimee) continue;
                const cle = JSON.stringify([ Commun.norm(r.attaquant), Commun.norm(r.cible), Commun.norm(r.lieu), r.date.ms, r.occupation, r.a, r.d, r.tours.map(t => [t.camp, t.base, t.bonus, t.pertes]) ]);
                if (!groupes.has(cle)) groupes.set(cle, []);
                groupes.get(cle).push(r);
            }
            for (const groupe of groupes.values()) { if (groupe.length < 2) continue; for (const r of groupe) r.doublons = groupe.filter(a => a !== r).map(a => a.numero); }
        }
        function afficherRapports(rapports, erreurs = [], texteSource = '') {
            const destination = document.getElementById('rc-resultats');
            delete destination.dataset.attente;
            if (!rapports.length) { destination.innerHTML = `<p class="rc-alerte">Aucun combat exploitable. ${echapper(erreurs.map(texteErreur).join(' ; ') || 'Ouvrez un message contenant un rapport complet ou collez son texte.')}</p>`; afficherSaisie(true); return; }
            detecterDoublons(rapports);
            const cible = cibleForum();
            const pertes = cible ? rapports.map(r => attribuerPertes(r, cible)) : [];
            const retenus = cible ? rapports.filter((_, i) => pertes[i].retenu) : rapports;
            const total = champ => somme(rapports.map(r => r[champ]));
            const pertesAllies = somme(pertes.map(p => p.allies));
            const pertesCible = somme(pertes.map(p => p.cible));
            const html = [`<div class="fz-cartes rc-bilan">
                <div class="fz-carte"><span>Combats</span><strong>${retenus.length} / ${rapports.length}</strong></div>
                <div class="fz-carte"><span>${cible ? 'Pertes alliées' : 'Pertes attaquants'}</span><strong>${fmt(cible ? pertesAllies : total('pertesAtt'))}</strong></div>
                <div class="fz-carte"><span>${cible ? 'Pertes cible' : 'Pertes défenseurs'}</span><strong>${fmt(cible ? pertesCible : total('pertesDef'))}</strong></div>
            </div>`];
            const nbDoublons = rapports.filter(r => r.doublons.length).length;
            html.push(`<div class="rc-actions-bilan">
                <span id="rc-alerte-doublons" class="rc-alerte">${nbDoublons ? `${nbDoublons} RC identiques à examiner.` : ''}</span>
                <div class="rc-actions-boutons"><button type="button" class="fz-bouton" id="rc-copier-bilan">Copier le bilan</button><button type="button" class="fz-bouton" id="rc-aide" aria-label="Aide sur les sigles et les niveaux">? Aide</button></div>
            </div>`);
            const b = cible ? bilanCible(retenus, cible) : null;
            if (b) {
                html.push(`<div class="rc-synthese-cible">
                    <div><strong>${echapper(cible)}</strong> ${syntheseLevels(b)}</div>
                </div>`);
                html.push(InterfaceGraphique.details('Bilan Levels', syntheseLevels(b), '', '', 'rc-bilan-cible'));
            }
            html.push(InterfaceGraphique.details('Rapports de combat', `${rapports.length} RC`, '', 'rc-liste-combats'));
            if (erreurs.length) html.push(InterfaceGraphique.details('RC non exploités', `${erreurs.length} RC`, `<div class="fz-alerte">${erreurs.map(e => `<div>${echapper(texteErreur(e))}</div>`).join('')}</div>`, 'rc-erreurs-extraction'));
            destination.innerHTML = html.join('');
            destination.querySelector('.rc-actions-boutons').append(boutonParametres);
            document.getElementById('rc-corps').scrollTop = 0;
            const levels = destination.querySelector('.rc-bilan-cible');
            if (levels) AffichageRC.rendre(levels, corps => afficherBilanLevels(b, corps));
            const listeRC = destination.querySelector('#rc-liste-combats');
            AffichageRC.rendre(listeRC, liste => {
                liste.innerHTML = rapports.map(r => {
                    const couleur = /gagnée/i.test(r.issue) ? 'fz-succes' : /perdue/i.test(r.issue) ? 'fz-echec' : 'fz-neutre';
                    const lieuCourt = Commun.lieuCourt(r.lieu);
                    const issueCourte = {'Attaque perdue': 'Défaite', 'Défense perdue': 'Défaite', 'Attaque gagnée': 'Victoire', 'Défense gagnée': 'Victoire'}[r.issue] || r.issue;
                    return `<details id="rc-combat-${r.numero}" class="rc-combat fz-detail ${couleur}"> <summary> <strong>${echapper(issueCourte)}</strong> : ${echapper(r.attaquant)} → ${echapper(r.cible)} (${echapper(lieuCourt)}) ${r.dateAuteur?.texte ? `<span class="rc-date-auteur">[${echapper(r.dateAuteur.texte)}]</span>` : ''} </summary> <div class="rc-interieur"></div></details>`;
                }).join('');
                for (const [i, menu] of [...liste.children].entries()) {
                    const r = rapports[i];
                    AffichageRC.rendre(menu, corps => {
                        const nA = CalculArmee.sommeUnites(r.a), nD = CalculArmee.sommeUnites(r.d);
                        const defenses = r.defenses;
                        corps.innerHTML = ` <p>Auteur : ${echapper(r.auteur)}</p>
                    ${r.occupation ? `<p>Armée d’occupation : ${r.occupationCamp === 'allie' ? 'Allié' : 'Non déterminé'}</p>` : ''}
                    ${cible && !attribuerPertes(r, cible).retenu ? '<p class="rc-alerte">RC hors sujet — exclu du bilan.</p>' : ''}
                    ${r.dateEstimee ? '<p class="rc-alerte">Date ou heure de réception du RC inconnue.</p>' : ''}
                    ${r.doublons.length ? `<p class="rc-alerte rc-doublon">RC identiques à examiner : ${r.doublons.map(numero => InterfaceGraphique.lienRC({numero})).join(' · ')}</p>` : ''}
                    <div class="rc-chiffres"><div><small>Attaquants initiaux</small><b>${fmt(nA)}</b><small>Pertes : ${fmt(r.pertesAtt)} (${nA ? (r.pertesAtt * 100 / nA).toFixed(2) : 0} %)</small></div> <div><small>Défenseurs initiaux</small><b>${fmt(nD)}</b><small>Pertes : ${fmt(r.pertesDef)} (${nD ? (r.pertesDef * 100 / nD).toFixed(2) : 0} %)</small></div></div> <p>Survivants : attaquant <b>${fmt(somme(r.finAtt))}</b> · défenseur <b>${fmt(somme(r.finDef))}</b></p> <div class="rc-niveaux"> <section class="rc-niveau-camp rc-camp-att"> <h4>Niveaux de l’attaquant — ${echapper(r.attaquant)}</h4> <p>Armes : ${afficherArmesRC(r, 'att')}</p> <p>${afficherDefense(defenses.att)}</p>  </section> <section class="rc-niveau-camp rc-camp-def"> <h4>Niveaux du défenseur — ${echapper(r.cible)}</h4> <p>Armes : ${afficherArmesRC(r, 'def')}</p> <p>${afficherDefense(defenses.def)}</p> <p>Lieu : <b>${echapper(r.lieu)}</b></p>  </section> </div>  ${r.exces ? `<p class="rc-alerte">Attention : ${fmt(r.exces)} pertes dépassent les effectifs initiaux.</p>` : ''} ${bilanUnites(r)} ${r.xp.length ? `<p><b>XP :</b> ${r.xp.map((x) => `${fmt(x.quantite)} ${echapper(NOMS[x.source])} → ${echapper(NOMS[x.dest])}${x.applique !== x.quantite ? ' (quantité à vérifier)' : ''}`).join(' ; ')}</p>` : ''} ${afficherArmeeRestante(r, defenses)} <details><summary>Détail des tours (${Math.ceil(r.tours.length / 2)})</summary><table><thead><tr><th>Camp infligeant</th><th>Dégâts</th><th>Bonus</th><th>Unités tuées</th></tr></thead><tbody>${r.tours.map((t) => `<tr><td>${t.camp === 'att' ? 'Attaquant' : 'Défenseur'}</td><td>${fmt(t.base)}</td><td>${fmt(t.bonus)}</td><td>${fmt(t.pertes)}</td></tr>`).join('')}</tbody></table></details>`;
                    });
                }
            });
            destination.querySelector('#rc-aide')?.addEventListener('click', () => document.getElementById('rc-aide-dialog').showModal());
            const copierBilan = destination.querySelector('#rc-copier-bilan');
            if (copierBilan) copierBilan.onclick = async () => {
                const blocs = destination.querySelectorAll('.rc-bilan, .rc-synthese-cible, .rc-bilan-cible');
                const texte = [...blocs].map(bloc => {
                    const copie = bloc.cloneNode(true);
                    copie.querySelectorAll('details').forEach(d => d.open = true);
                    if (copie.tagName === 'DETAILS') copie.open = true;
                    copie.querySelectorAll('table').forEach(tableau => {
                        const lignes = [...tableau.rows].map(ligne => [...ligne.cells].map(cellule => cellule.textContent.trim()).join('\t'));
                        const contenu = document.createElement('pre');
                        contenu.textContent = lignes.join('\n');
                        tableau.replaceWith(contenu);
                    });
                    copie.querySelectorAll('button, .rc-statut-calcul, .rc-hors-copie').forEach(b => b.remove());
                    return copie.textContent.trim().replace(/\n[ \t]+/g, '\n');
                }).join('\n\n');
                copierBilan.textContent = (await fzCopier(texte)) ? 'Bilan copié' : 'Échec de la copie';
            };
            destination.onclick = e => {
                const lien = e.target.closest('.rc-lien-combat');
                if (!lien) return;
                e.preventDefault();
                AffichageRC.ouvrir(listeRC, destination);
                const combat = destination.querySelector(`#rc-combat-${lien.dataset.numero}`);
                if (!combat) return;
                AffichageRC.ouvrir(combat, destination);
                AffichageRC.positionner(combat, 8, true);
            };
            afficherSaisie(false);
        }
        function afficherSaisie(visible, vider = false) { if (visible) { actualiserBoutonPage(); document.getElementById('rc-actions').append(boutonParametres); } const saisie = document.getElementById('rc-saisie'); const texte = document.getElementById('rc-texte'); const actions = document.getElementById('rc-actions-resultats'); const resultats = document.getElementById('rc-resultats'); saisie.hidden = !visible; actions.hidden = visible; if (vider) { texte.value = ''; resultats.innerHTML = ''; delete resultats.dataset.attente; } if (visible) document.getElementById('rc-corps').scrollTop = 0; }
        function actualiserBoutonPage() { const bouton = document.getElementById('rc-page'); if (bouton) bouton.hidden = !SourceDonnees.pageDisponible; }
        function ouvrir() { actualiserBoutonPage(); document.getElementById('rc-panneau').hidden = false; document.getElementById('rc-corps').focus({preventScroll: true}); }
        const style = document.createElement('style');
        style.textContent = `
            #rc-panneau .rc-resume-bilan { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 2fr); gap: 5px 10px; margin: 6px 0; }
            #rc-panneau .rc-resume-bilan dt { color: var(--fz-texte-secondaire); font-weight: bold; }
            #rc-panneau .rc-resume-bilan dd { margin: 0; overflow-wrap: anywhere; min-width: 0; }
            #rc-panneau #rc-parametres-dialog input[type="radio"] { width: auto; }
            #rc-panneau #rc-parametres-dialog fieldset { margin: 8px 0; }
            #rc-panneau #rc-parametres-dialog fieldset label { display: block; margin: 5px 0; }
            #rc-panneau .rc-actions-bilan { display: flex; align-items: center; justify-content: space-between; gap: 8px; margin: 6px 0; }
            #rc-panneau .rc-actions-boutons { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
            #rc-panneau .rc-alerte { color: var(--fz-alerte); }
            #rc-panneau .rc-armee-restante { padding: var(--fz-padding); background: var(--fz-carte); border-radius: var(--fz-rayon-carte); line-height: 1.6; overflow-wrap: anywhere; }
            #rc-panneau .rc-bilan { grid-template-columns: repeat(3, minmax(0, 1fr)); }
            #rc-panneau { flex: 1 1 auto; display: flex; flex-direction: column; min-width: 0; min-height: 0; }
            #rc-saisie, #rc-resultats { flex: 1 1 auto; }
            #rc-corps { flex: 1 1 auto; min-width: 0; min-height: 0; overflow: auto; overscroll-behavior: contain; overflow-anchor: none; scroll-behavior: auto !important; touch-action: pan-x pan-y pinch-zoom; }
            #rc-panneau details, #rc-panneau summary { position: static; float: none; clear: both; min-width: 0; }
            #rc-panneau details { display: block; }
            #rc-panneau details > summary { display: list-item; }
            #rc-panneau details:not([open]) > :not(summary) { display: none !important; }
            #rc-panneau #rc-resultats { min-width: 0; overflow-wrap: anywhere; }
            #rc-panneau .fz-detail { overflow: visible; }
            #rc-panneau .fz-interieur { overflow: visible; min-width: 0; }
            #rc-panneau .fz-table-scroll, #rc-panneau .rc-table-scroll { overflow-x: auto; max-width: 100%; min-width: 0; -webkit-overflow-scrolling: touch; }
            #rc-panneau th, #rc-panneau td { white-space: normal; overflow-wrap: anywhere; }
            #rc-panneau select { max-width: 100%; }
            #rc-panneau .rc-actions-bilan { flex-wrap: wrap; }
            #rc-panneau .rc-camp-att { border-left: 4px solid var(--fz-echec); }
            #rc-panneau .rc-camp-def { border-left: 4px solid var(--fz-succes); }
            #rc-panneau .rc-chiffres { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: var(--fz-espacement); }
            #rc-panneau .rc-chiffres > div { display: flex; flex-direction: column; gap: 4px; padding: var(--fz-padding); background: var(--fz-gradient-carte); border: 1px solid var(--fz-bordure-carte); border-radius: var(--fz-rayon-carte); box-shadow: var(--fz-ombre-relief); }
            #rc-panneau .rc-chiffres b { font-size: var(--fz-taille-16); }
            #rc-panneau .rc-date-auteur { margin-left: 8px; font-size: 0.85em; opacity: 0.85; }
            #rc-panneau .rc-lien-combat { color: inherit; font-weight: 700; text-decoration: underline; cursor: pointer; }
            #rc-panneau .rc-interieur { padding: 10px; background: rgba(255, 244, 217, .35); min-width: 0; }
            #rc-panneau .rc-interieur > details { margin-top: 10px; }
            #rc-panneau .rc-niveau-camp { padding: var(--fz-padding); border-radius: var(--fz-rayon-carte); background: var(--fz-gradient-carte); border: 1px solid var(--fz-bordure-carte); box-shadow: var(--fz-ombre-relief); }
            #rc-panneau .rc-niveau-camp h4 { margin: 0 0 6px; color: var(--fz-texte); font-size: var(--fz-taille-14); }
            #rc-panneau .rc-niveau-camp p { margin: 4px 0; }
            #rc-panneau .rc-niveau-compatible { color: #176b32; font-weight: 700; }
            #rc-panneau .rc-stat-max { font-weight: 700; }
            #rc-panneau #rc-parametres { min-width: 36px; font-size: 18px; }
            #rc-panneau dialog { color: var(--fz-texte); background: var(--fz-gradient-fond); border: 2px solid var(--fz-bordure); border-radius: var(--fz-rayon-panneau); box-shadow: var(--fz-ombre-panneau); padding: 16px; max-width: min(520px, 92vw); max-height: 85vh; max-height: 85dvh; overflow: auto; font: var(--fz-taille-texte) var(--fz-police); }
            #rc-panneau dialog h3 { margin: 0 0 10px; padding: 6px 14px; background: var(--fz-gradient-titre); border: 1px solid var(--fz-bordure); border-radius: 30px; text-align: center; text-transform: uppercase; font-size: var(--fz-taille-14); box-shadow: var(--fz-ombre-relief); }
            #rc-panneau dialog::backdrop { background: rgba(0,0,0,.45); }
            #rc-panneau dialog p { white-space: normal; margin: 6px 0; }
            #rc-panneau dialog input { width: 90px; padding: 5px 8px; }
            #rc-panneau dialog .fz-actions { margin-top: 10px; }
            #rc-panneau .rc-niveaux { display: flex; flex-direction: column; gap: var(--fz-espacement); margin: 10px 0; }
            #rc-panneau .rc-synthese-cible { display: flex; flex-direction: column; gap: 8px; margin: 8px 0; padding: var(--fz-padding); background: var(--fz-gradient-carte); border: 1px solid var(--fz-bordure-carte); border-radius: var(--fz-rayon-carte); box-shadow: var(--fz-ombre-relief); font-size: var(--fz-taille-14); }
            #rc-panneau #rc-actions-resultats { margin-top: 12px; margin-bottom: 0; }
            #rc-panneau #rc-copier-bilan { flex-shrink: 0; }
            @media (max-width: 800px) {
                #rc-panneau .rc-table-adaptative,
                #rc-panneau .rc-table-adaptative tbody { display: block; }
                #rc-panneau .rc-table-adaptative { position: relative; }
                #rc-panneau .rc-table-adaptative .rc-table-entete { position: absolute; width: 1px; height: 1px; padding: 0; margin: -1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }
                #rc-panneau .rc-table-adaptative tr:not(.rc-table-entete) { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 2px 6px; margin: 6px 0; padding: 6px; background: var(--fz-gradient-carte); border: 1px solid var(--fz-bordure); border-radius: var(--fz-rayon-carte); }
                #rc-panneau .rc-table-adaptative td { display: block; min-width: 0; text-align: left; border: 0; padding: 3px; }
                #rc-panneau .rc-table-adaptative td::before { content: attr(data-colonne); display: block; color: var(--fz-texte-secondaire); font-size: .85em; }
                #rc-panneau .rc-table-adaptative td:first-child,
                #rc-panneau .rc-table-adaptative td[data-colonne="Observation"],
                #rc-panneau .rc-table-adaptative td[data-colonne="RC décisifs"],
                #rc-panneau .rc-table-adaptative td[data-colonne="RC en accord"] { grid-column: 1 / -1; }
            }
            @media (max-width: 650px) { #rc-panneau .rc-chiffres { grid-template-columns: 1fr; } #rc-panneau .rc-bilan { grid-template-columns: repeat(auto-fit, minmax(min(100%, 130px), 1fr)); } #rc-panneau .fz-interieur, #rc-panneau .rc-interieur { padding: 6px; } }
        `;
        document.head.append(style);
        Analyses.enregistrer('rc', 'Analyse RC', ouvrir, () => afficherSaisie(true, true));
        const panneau = document.createElement('section');
        panneau.id = 'rc-panneau';
        panneau.hidden = true;
        panneau.innerHTML = ` <div id="rc-corps" class="fz-corps" tabindex="0" role="region" aria-label="Analyse RC"> <div id="rc-saisie"> <div id="rc-actions" class="fz-actions"> <button class="fz-bouton" id="rc-page">Analyser la page</button> <button type="button" class="fz-bouton" id="rc-parametres" title="Paramètres de calcul et d’affichage" aria-label="Paramètres de calcul et d’affichage">⚙</button> <button type="button" class="fz-bouton" id="rc-presse">📋 Coller</button> <button class="fz-bouton" id="rc-coller">Analyser le texte collé</button> </div> <textarea id="rc-texte" class="fz-saisie" placeholder="Collez ici un ou plusieurs rapports de combat complets…"> </textarea> ${estMessagerie ? ` <p class="fz-note"> Messagerie : ouvrez les conversations à analyser. Tous les rapports de combat visibles dans ces conversations seront récupérés, même si une conversation contient plusieurs combats. </p> ` : ''} </div> <div id="rc-resultats"></div> <div id="rc-actions-resultats" class="fz-actions" hidden> <button class="fz-bouton" id="rc-modifier"> Modifier la saisie </button> <button class="fz-bouton" id="rc-nouveau"> Nouvelle analyse </button> </div> </div> `;
        panneau.insertAdjacentHTML('beforeend', `
            <dialog id="rc-aide-dialog" aria-labelledby="rc-aide-titre">
                <h3 id="rc-aide-titre">Aide — Analyse RC</h3>
                <p><b>RC</b> : rapport de combat · <b>TdC</b> : terrain de chasse.</p>
                <p><b>A</b> : armes · <b>B</b> : bouclier · <b>D</b> : Dôme · <b>L</b> : Loge.</p>
                <p><b>XP</b> : transformations indiquées dans le rapport, sans estimation du taux.</p>
                <p><b class="rc-niveau-compatible">25 en vert</b> : niveau unique compatible à la date du RC, selon les données et le modèle ; pas nécessairement le niveau actuel.</p>
                <p><b>≥25</b> : au moins 25 · <b>≤25</b> : au plus 25 · <b>25–28</b> : intervalle · <b>25/28</b> : candidats distincts · <b>?</b> : inconnu ou estimation conditionnelle · <b>!</b> : contradiction · <b>—</b> : non déterminable ou non applicable.</p>
                <p><b>B/D, B/L</b> : couples compatibles, à lire ensemble. À bonus défensif égal, si B augmente, D ou L diminue dans les couples possibles ; cela ne signifie pas que les niveaux réels régressent.</p>
                <p><b>*</b> : date ou heure de réception du RC inconnue. Une estimation probable n’est pas une preuve certaine.</p>
                <form method="dialog" class="fz-actions"><button class="fz-bouton">Fermer</button></form>
            </dialog>
            <dialog id="rc-parametres-dialog" aria-labelledby="rc-parametres-titre">
                <h3 id="rc-parametres-titre">Paramètres de calcul et d’affichage</h3>
                <form id="rc-parametres-form">
                    <p><label for="rc-niveau-max">NIVEAU_MAX</label> <input type="number" id="rc-niveau-max" min="10" max="100" step="1" required></p>
                    <p>Valeur par défaut : ${Commun.NIVEAU_MAX_DEFAUT}. Ce paramètre détermine les domaines de recherche (armes, bouclier, Dôme, et Loge), pas un niveau établi. Une valeur élevée peut ralentir fortement l’analyse.</p>
                    <p>La modification s’applique à la prochaine analyse ; les résultats précédents seront effacés.</p>
                    <p id="rc-parametres-apercu"></p>
                    <div class="fz-actions"><button type="submit" class="fz-bouton">Enregistrer</button><button type="button" class="fz-bouton" id="rc-parametres-reset">Valeur par défaut</button><button type="button" class="fz-bouton" id="rc-parametres-annuler">Annuler</button></div>
                </form>
            </dialog>`);
        Analyses.contenu.append(panneau);
        const boutonParametres = panneau.querySelector('#rc-parametres');
        const dialogueParametres = panneau.querySelector('#rc-parametres-dialog');
        const champNiveau = panneau.querySelector('#rc-niveau-max');
        const actualiserApercu = () => {
            const n = champNiveau.valueAsNumber;
            panneau.querySelector('#rc-parametres-apercu').textContent = Commun.niveauMaxValide(n) ? `A/B/D/L max. ${n}` : 'Saisissez un entier de 10 à 100 (limites de sécurité du calcul).';
        };
        boutonParametres.onclick = () => { champNiveau.value = Commun.NIVEAU_MAX; actualiserApercu(); dialogueParametres.showModal(); };
        champNiveau.addEventListener('input', actualiserApercu);
        panneau.querySelector('#rc-parametres-reset').onclick = () => { champNiveau.value = Commun.NIVEAU_MAX_DEFAUT; actualiserApercu(); };
        panneau.querySelector('#rc-parametres-annuler').onclick = () => dialogueParametres.close();
        panneau.querySelector('#rc-parametres-form').onsubmit = e => {
            e.preventDefault();
            const n = champNiveau.valueAsNumber;
            if (!Commun.niveauMaxValide(n)) return;
            if (n !== Commun.NIVEAU_MAX) {
                Commun.NIVEAU_MAX = n;
                try { localStorage.setItem(Commun.NIVEAU_MAX_CLE, String(n)); } catch (e) { console.warn('Paramètre non persisté', e); }
                panneau.querySelector('#rc-resultats').replaceChildren();
                afficherSaisie(true);
            }
            dialogueParametres.close();
        };
        document.getElementById('rc-modifier').onclick = () => { afficherSaisie(true); };
        document.getElementById('rc-nouveau').onclick = () => { afficherSaisie(true, true); };
        document.getElementById('rc-texte').value = '';
        actualiserBoutonPage();
        document.getElementById('rc-presse').onclick = (e) => fzColler(document.getElementById('rc-texte'), e.currentTarget);
        document.getElementById('rc-coller').onclick = () => { const texte = document.getElementById('rc-texte').value; const blocs = decouperForum(texte); afficherResultats(blocs.length ? blocs : decouper(texte), texte); };
        document.getElementById('rc-page').onclick = () => { actualiserBoutonPage(); if (!SourceDonnees.pageDisponible) return; const texte = SourceDonnees.page(); document.getElementById('rc-texte').value = texte; afficherResultats(SourceDonnees.estForum ? decouperForum(texte) : decouper(texte), texte); };
    }
}

class BilanTdC {
    static init() {
        if (!Commun.pseudo) return;
        InterfaceGraphique.init();
        const parseNum = Commun.nombre;
        function parsePosts(text, now) {
            const posts = SourceDonnees.contenusForum(text, now).map(p => ({...p, entries: [], notes: []}));
            posts.forEach(function (p) {
                var sumB = [], sumV = [], rawB = [], rawV = [];
                p.lines.forEach(function (l) {
                    var m;
                    if ((m = l.match(/Butin chez\s+([^\s:]+)\s*:\s*([\d ]+)\s*cm/i))) sumB.push({ type: 'butin', target: m[1], amount: parseNum(m[2]) });
                    else if ((m = l.match(/Vol par\s+([^\s:]+)\s*:\s*([\d ]+)\s*cm/i))) sumV.push({ type: 'vol', target: m[1], amount: parseNum(m[2]) });
                    else if ((m = l.match(/fourmis\s+ont\s+conquis\s+([\d\s\u00a0\u202f]+)\s*cm(?:²|2)?(?:.*?Ces terres appartenaient à\s+([^\s.]+))?/i))) { rawB.push({ type: 'butin', target: m[2] || '', amount: parseNum(m[1]) }); }
                    else if ((m = l.match(/(\S+)\s+vous a pris\s+([\d ]+)\s*cm/i))) rawV.push({ type: 'vol', target: m[1], amount: parseNum(m[2]) });
                });
                function pick(sum, raw, label) {
                    if (!sum.length) return raw;
                    if (!raw.length) return sum;
                    const parJoueur = entries => {
                        const resultats = new Map();
                        for (const e of entries) {
                            const cle = Commun.norm(e.target);
                            if (!cle) return null;
                            resultats.set( cle, (resultats.get(cle) || 0) + e.amount );
                        }
                        return resultats;
                    };
                    const a = parJoueur(sum);
                    const b = parJoueur(raw);
                    if ( a && b && a.size === b.size && [...a].every(([pseudo, total]) => b.get(pseudo) === total)
                    ) {
                        p.notes.push({ warn: false, text: 'Détail retenu : ' + raw.length + ' flood(s), mêmes montants par joueur.' });
                        return raw;
                    }
                    p.notes.push({ warn: true, text: 'Le détail ne correspond pas au récapitulatif pour le ' + label + '. Le récapitulatif est retenu.' });
                    return sum;
                }
                p.entries = pick(sumB, rawB, 'butin').concat(pick(sumV, rawV, 'vol'));
                if (p.entries.length && p.lines.some(function (l) { return /^Moi(\s|,|$)/.test(l) || /Participants \(messages/i.test(l); })) {
                    p.entries = [];
                    p.notes.push({ warn: false, text: 'Message privé collé dans le post : ignoré (les floods sont déjà dans leurs posts d\u2019origine).' });
                }
            });
            return posts.filter(function (p) { return p.entries.length || p.lines.length; });
        }
        function construireAuteurs(posts) { const membres = new Map(); const partage = posts.some((p) => p.tagPost); for (const p of posts) { const cle = Commun.norm(p.authorPost || p.author); if (!cle) continue; const tag = partage ? p.tagPost : Commun.alliance; if (!tag) continue; const precedent = membres.get(cle); if (precedent && precedent !== tag) membres.set(cle, null); else if (!membres.has(cle)) membres.set(cle, tag); } if (Commun.pseudo && Commun.alliance) { membres.set(Commun.norm(Commun.pseudo), Commun.alliance); } return membres; }
        function compute(posts, excluded, nous) {
            const players = {}, targets = {}, allis = {};
            const t = {butin: 0, vol: 0, net: 0, floods: 0, nButin: 0, nVol: 0, ignored: 0, used: 0, internes: 0, nInternes: 0, horsAlliance: 0};
            const allianceDe = (pseudo) => { const cle = Commun.norm(pseudo); return corrections.has(cle) ? corrections.get(cle) : auteurs.get(cle); };
            posts.forEach((p, i) => {
                if (!p.entries.length) { t.ignored++; return; }
                if (excluded.has(i)) return;
                t.used++;
                const allianceAuteur = allianceDe(p.author) || p.tag || (forumPartage ? null : nous);
                for (const e of p.entries) {
                    const allianceCible = allianceDe(e.target);
                    const gagnant = e.type === 'butin' ? allianceAuteur : allianceCible;
                    const perdant = e.type === 'butin' ? allianceCible : allianceAuteur;
                    if (gagnant === nous && perdant === nous) { t.internes += e.amount; t.nInternes++; continue; }
                    if (gagnant && perdant && gagnant !== nous && perdant !== nous) { t.horsAlliance++; continue; }
                    let eff;
                    if (gagnant === nous) eff = 'butin';
                    else if (perdant === nous) eff = 'vol';
                    else if (gagnant && gagnant !== nous) eff = 'vol';
                    else if (perdant && perdant !== nous) eff = 'butin';
                    else continue;
                    const pk = Commun.norm(p.author), tk = Commun.norm(e.target);
                    const P = players[pk] || (players[pk] = {name: p.author, tag: allianceAuteur || '', butin: 0, vol: 0, n: 0});
                    const T = targets[tk] || (targets[tk] = {name: e.target, butin: 0, vol: 0, n: 0});
                    const ak = allianceAuteur || '';
                    const A = allis[ak] || (allis[ak] = {tag: ak, butin: 0, vol: 0, n: 0});
                    [P, T, A].forEach((o) => { o[eff] += e.amount; o.n++; });
                    t[eff] += e.amount;
                    t.floods++;
                    if (eff === 'butin') t.nButin++; else t.nVol++;
                }
            });
            const list = (o) => Object.values(o).map((v) => { v.net = v.butin - v.vol; return v; }).sort((a, b) => b.net - a.net);
            t.net = t.butin - t.vol;
            return {players: list(players), targets: list(targets), alliances: list(allis), totals: t, nous};
        }
        var excluded = new Set(), posts = [], last = null;
        let auteurs = new Map(), corrections = new Map(), forumPartage = false;
        var fmt = function (n) { return n.toLocaleString('fr-FR'); };
        function signed(n) { return n === 0 ? '0' : (n > 0 ? '+' : '−') + fmt(Math.abs(n)); }
        const esc = Commun.echapper;
        var css = `
            #tdc-panel { flex: 1 1 auto; display: flex; flex-direction: column; min-height: 0; }
            #tdc-panel .tdc-body { flex: 1 1 auto; display: flex; flex-direction: column; gap: 8px; min-height: 0; overflow: auto; }
            #tdc-panel h3 { margin: 0 0 6px; font-size: var(--fz-taille-14); color: var(--fz-texte); }
            #tdc-panel .tdc-topic { text-align: center; font-weight: 700; font-size: var(--fz-taille-14); overflow-wrap: anywhere; margin-bottom: 4px; }
            #tdc-panel .tdc-tiles { grid-template-columns: repeat(3, minmax(0, 1fr)); margin-bottom: 0; }
            #tdc-panel .tdc-tile { min-width: 0; gap: 5px; }
            #tdc-panel .tdc-k { font-size: var(--fz-taille-13); font-weight: 600; }
            #tdc-panel .tdc-n { font-size: var(--fz-taille-18); font-weight: 700; font-variant-numeric: tabular-nums; overflow-wrap: anywhere; max-width: 100%; }
            #tdc-panel .tdc-u { font-size: var(--fz-taille-12); }
            #tdc-panel .tdc-internes { text-align: center; font-size: var(--fz-taille-12); color: var(--fz-texte-secondaire); }
            #tdc-panel .tdc-scroll { overflow-x: auto; }
            #tdc-panel .tdc-exclusion { text-align: center; font-style: italic; }
            #tdc-panel .tdc-summary-copy { display: flex; align-items: center; justify-content: space-between; gap: 8px; flex-wrap: wrap; min-height: 28px; }
            #tdc-panel .tdc-copy-detail { padding: 3px 8px; min-height: 26px; font-size: var(--fz-taille-12); }
            #tdc-panel table { font-variant-numeric: tabular-nums; }
            #tdc-panel th,
            #tdc-panel td { background: none; color: inherit; }
            #tdc-panel th { color: var(--fz-texte-secondaire); }
            #tdc-panel .b { color: #305e20; }
            #tdc-panel .v { color: var(--fz-alerte); }
            #tdc-panel tfoot td { font-weight: 700; border-top: 2px solid var(--fz-bordure); }
            #tdc-panel .tdc-post { display: flex; gap: var(--fz-espacement); align-items: flex-start; padding: 8px; border-bottom: 1px solid var(--fz-bordure); }
            #tdc-panel .tdc-post.off { opacity: .5; }
            #tdc-panel .tdc-note,
            #tdc-panel .tdc-muted { font-size: var(--fz-taille-12); color: var(--fz-texte-secondaire); }
            #tdc-panel .tdc-note.warn { color: var(--fz-alerte); }
            #tdc-panel .tdc-phrase { font-weight: 700; font-size: var(--fz-taille-14); text-align: center; padding: var(--fz-padding); background: var(--fz-gradient-carte); border: 1px solid var(--fz-bordure-carte); border-radius: var(--fz-rayon-carte); box-shadow: var(--fz-ombre-relief); }
            #tdc-panel .tdc-sub { font-size: var(--fz-taille-11); color: var(--fz-texte-secondaire); font-weight: 400; }
            #tdc-panel .tdc-interieur { padding: var(--fz-padding); background: rgba(255, 244, 217, .35); overflow-x: auto; }
            #tdc-panel .fz-detail { margin: 0; flex-shrink: 0; }
            #tdc-panel select { font: inherit; font-size: var(--fz-taille-13); margin-left: 5px; padding: 5px 8px; background: var(--fz-saisie); color: var(--fz-texte); border: 1px solid var(--fz-bordure); border-radius: var(--fz-rayon-bouton); box-shadow: var(--fz-ombre-creuse); }
            #tdc-panel input[type="checkbox"] { accent-color: var(--fz-succes); }
            #tdc-panel .tdc-actions { padding: 10px; margin: 0; flex-shrink: 0; }
            @media (max-width: 650px) { #tdc-panel .tdc-n { font-size: var(--fz-taille-13); } #tdc-panel .tdc-k, #tdc-panel .tdc-u { font-size: var(--fz-taille-11); } }
        `;
        var st = document.createElement('style');
        st.textContent = css;
        document.head.appendChild(st);
        var nous = '', groups = [], openState = {};
        var CLE_NOUS = 'fz_bilantdc_nous';
        function lireNous() { try { return localStorage.getItem(CLE_NOUS); } catch (e) { return null; } }
        function ecrireNous(v) { try { localStorage.setItem(CLE_NOUS, v); } catch (e) {} }
        function etiquette(tag) { return tag || 'Sans tag'; }
        function draw() {
            var body = document.getElementById('tdc-body');
            [].forEach.call(body.querySelectorAll('details'), function (d) { openState[d.getAttribute('data-k')] = d.open; });
            last = compute(posts, excluded, nous);
            var t = last.totals, multi = groups.length > 1;
            function table(list, label, nameFn) {
                if (!list.length) return '<p class="tdc-muted">Aucune donnée.</p>';
                var tn = 0, tf = 0;
                var rows = list.map(function (r) { tn += r.net; tf += r.n; return '<tr><td>' + nameFn(r) + '<div class="tdc-sub"><span class="b">' + signed(r.butin) + '</span> · <span class="v">' + signed(-r.vol) + '</span></div></td>' + '<td class="' + (r.net < 0 ? 'v' : 'b') + '"><strong>' + signed(r.net) + '</strong></td><td>' + r.n + '</td></tr>'; }).join('');
                return '<div class="tdc-scroll"><table><thead><tr><th>' + label + '</th><th>Net</th><th>Floods</th></tr></thead><tbody>' + rows +
                    '</tbody><tfoot><tr><td>Total</td><td class="' + (tn < 0 ? 'v' : 'b') + '">' + signed(tn) + '</td><td>' + tf + '</td></tr></tfoot></table></div>';
            }
            function det(k, titre, contenu, idCopie = '', libelleCopie = '') {
                return `
                    <details class="fz-detail" data-k="${k}"${openState[k] ? ' open' : ''}>
                        <summary${idCopie ? ' class="tdc-summary-copy"' : ''}>
                            ${titre}
                            ${idCopie ? `<button type="button" class="fz-bouton tdc-copy-detail" id="${idCopie}">${libelleCopie}</button>` : ''}
                        </summary>
                        <div class="tdc-interieur">${contenu}</div>
                    </details>
                `;
            }
            var select = multi ? '<div class="tdc-nous">Notre alliance : <select id="tdc-nous">' + groups.map(function (g) {
            return '<option value="' + esc(g) + '"' + (g === nous ? ' selected' : '') + '>' + esc(etiquette(g)) + '</option>';
            }).join('') + '</select><div class="tdc-note">Le sens des mouvements est déterminé par les alliances des joueurs identifiés.</div></div>' : '';
            const choixInconnus = (p) => {
                const dejaVus = new Set();
                return p.entries.map((e) => {
                    const cle = Commun.norm(e.target);
                    if (!cle || auteurs.has(cle) || dejaVus.has(cle)) return '';
                    dejaVus.add(cle);
                    const valeur = corrections.get(cle) || '';
                    return '<div class="tdc-note">Alliance de ' + esc(e.target) +
                        ' (non identifié parmi les auteurs) : <select class="tdc-affiliation" data-pseudo="' + esc(e.target) + '">' +
                        '<option value=""' + (!valeur ? ' selected' : '') + '>Inconnue</option>' +
                        '<option value="nous"' + (valeur === nous ? ' selected' : '') + '>Notre alliance</option>' +
                        '<option value="autre"' + (valeur === '__autre__' ? ' selected' : '') + '>Autre alliance</option>' +
                        '</select></div>';
                }).join('');
            };
            var list = posts.length ? posts.map(function (p, i) {
            var ok = p.entries.length > 0, on = ok && !excluded.has(i);
            var what = ok ? p.entries.map(function (e) {
                return '<span class="' + (e.type === 'butin' ? 'b' : 'v') + '">' + (e.type === 'butin' ? '+' : '−') + fmt(e.amount) + ' · ' + esc(e.target) + '</span>';
            }).join(' &nbsp; ') : '<span class="tdc-muted">rien de reconnu, ignoré</span>';
            var notes = p.notes.map(function (n) { return '<div class="tdc-note' + (n.warn ? ' warn' : '') + '">' + esc(n.text) + '</div>'; }).join('');
            return '<div class="tdc-post' + (on ? '' : ' off') + '"><input type="checkbox" data-i="' + i + '" id="tdc-ck' + i + '" ' + (on ? 'checked' : '') + (ok ? '' : ' disabled') + '>' +
                '<label for="tdc-ck' + i + '"><strong>' + esc(p.author) + '</strong>' + (p.tag ? ' <span class="tdc-sub">' + esc(p.tag) + '</span>' : '') + ' ' + what + notes + choixInconnus(p) + '</label></div>';
            }).join('') : '<p class="tdc-muted">Aucun post trouvé sur cette page. Ouvrez une section du forum, puis cliquez sur Actualiser.</p>';
            var autres = groups.filter(function (g) { return g !== nous; });
            var nomNous = etiquette(nous), nomAutres = autres.map(etiquette).join(', ') || 'les autres';
            var phrase = '';
            if (multi) phrase = t.net < 0 ? nomAutres + (autres.length > 1 ? ' doivent' : ' doit') + ' rendre à ' + nomNous + ' : ' + fmt(-t.net) + ' cm²'
                : (t.net > 0 ? nomNous + ' doit rendre à ' + nomAutres + ' : ' + fmt(t.net) + ' cm²' : 'Comptes à l\u2019équilibre');
            var camps = multi ? '<div><h3>Récupéré par camp</h3><div class="tdc-scroll"><table><thead><tr><th>Camp</th><th>Récupéré</th><th>Floods</th></tr></thead><tbody>' +
                '<tr><td>' + esc(nomNous) + ' <span class="tdc-sub">(nous)</span></td><td class="b"><strong>' + signed(t.butin) + '</strong></td><td>' + t.nButin + '</td></tr>' +
                '<tr><td>' + esc(nomAutres) + '</td><td class="v"><strong>' + signed(-t.vol) + '</strong></td><td>' + t.nVol + '</td></tr>' +
                '</tbody><tfoot><tr><td>Bilan</td><td class="' + (t.net < 0 ? 'v' : 'b') + '">' + signed(t.net) + '</td><td>' + t.floods + '</td></tr></tfoot></table></div></div>' : '';
            const titreTopic = document.querySelector('#forum > h2') ?.textContent.trim() || '';
            const couleurBilan = t.net < 0 ? 'v' : t.net > 0 ? 'b' : '';
            body.innerHTML = `
                <div class="tdc-topic"> Bilan du Topic : ${esc(titreTopic)} </div>
                <div class="fz-cartes tdc-tiles">
                    <div class="fz-carte tdc-tile fz-succes"> <div class="tdc-k">Terrain pris</div> <div class="tdc-n">${signed(t.butin)}</div> <div class="tdc-u"> ${t.nButin} flood${t.nButin > 1 ? 's' : ''} </div> </div>
                    <div class="fz-carte tdc-tile fz-echec"> <div class="tdc-k">Terrain perdu</div> <div class="tdc-n">${signed(-t.vol)}</div> <div class="tdc-u"> ${t.nVol} flood${t.nVol > 1 ? 's' : ''} </div> </div>
                    <div class="fz-carte tdc-tile"> <div class="tdc-k">Bilan net</div> <div class="tdc-n ${couleurBilan}"> ${signed(t.net)} </div> <div class="tdc-u"> ${t.floods} flood${t.floods > 1 ? 's' : ''} </div> </div>
                </div>
                <div class="tdc-note tdc-exclusion">
                    Attention : tous les RC d'un post contenant une conversation privée copiée sont ignorés (ligne commençant par « Moi » ou contenant « Participants (messages »).
                </div>
                ${t.nInternes > 0 ? ` <div class="tdc-internes"> Internes exclus : ${t.nInternes} (${fmt(t.internes)} cm²) </div> ` : ''}
                ` + (phrase ? '<div class="tdc-phrase">' + esc(phrase) + '</div>' : '') + select + camps +
                det(
                    'joueurs',
                    'Par auteur du post',
                    '<p class="tdc-note">Le membre qui a écrit le post (ex. Guitube).</p>' +
                    table(last.players, 'Auteur', function (r) {
                        return esc(r.name) + (multi ? ' <span class="tdc-sub">' + esc(etiquette(r.tag)) + '</span>' : '');
                    }),
                    'tdc-copy-auteurs',
                    'Copier par auteur'
                ) +
                det(
                    'cibles',
                    'Par joueur cité dans le post',
                    '<p class="tdc-note">Le joueur nommé après « Butin chez » ou « Vol par » (ex. mydolle).</p>' +
                    table(last.targets, 'Joueur cité', function (r) {
                        return esc(r.name);
                    }),
                    'tdc-copy-cibles',
                    'Copier par joueur'
                ) +
                det('posts', 'Posts lus (' + t.used + ', ' + t.ignored + ' ignoré' + (t.ignored > 1 ? 's' : '') + ')', '<p class="tdc-note">Décochez un post pour l’exclure du bilan.</p>' + list);
        }
        function refresh(texte) { excluded = new Set(); posts = parsePosts(texte, new Date()); corrections = new Map(); forumPartage = posts.some((p) => !!p.tagPost); auteurs = construireAuteurs(posts); var s = {}; posts.forEach(function (p) { if (p.entries.length) s[p.tagPost] = true; }); groups = Object.keys(s); var st = lireNous(); nous = Commun.alliance || ((st !== null && st.startsWith('t:')) ? st.slice(2) : ''); draw(); }
        function copyText(txt, btn, label) {
            fzCopier(txt).then(function (ok) {
                btn.textContent = ok ? 'Copié' : 'Copie impossible';
                setTimeout(function () { btn.textContent = label; }, 1800);
            });
        }
        function copyTable() {
            if (!last) return;
            const t = last.totals;
            const lignes = [];
            const floods = n => `${n} flood${n > 1 ? 's' : ''}`;
            const formatCourt = n => {
                const valeur = Math.abs(n);
                const signe = n > 0 ? '+' : n < 0 ? '-' : '';
                const unites = [ [1e12, 'T'], [1e9, 'G'], [1e6, 'M'] ];
                for (const [seuil, unite] of unites) {
                    if (valeur >= seuil) {
                        return signe + (valeur / seuil).toLocaleString('fr-FR', {
                            maximumFractionDigits: 2
                        }) + ' ' + unite;
                    }
                }
                return `${signe}${fmt(valeur)} cm²`;
            };
            const couleur = t.net > 0 ? '#008000' : '#FF0000';
            lignes.push('[center][color=#F54927][b]Bilan des prises de TdC[/b][/color][/center]');
            if (t.butin > 0) {
                lignes.push(`Notre alliance a récupéré [b]${fmt(t.butin)} cm²[/b] en ${floods(t.nButin)}.`);
                lignes.push('');
            }
            if (t.vol > 0) {
                lignes.push(`Nos adversaires ont récupéré [b]${fmt(t.vol)} cm²[/b] en ${floods(t.nVol)}.`);
                lignes.push('');
            }
            if (t.net !== 0) {
                const nature = t.net > 0 ? 'bénéfice' : 'déficit';
                lignes.push(`Cela représente donc un ${nature} de [color=${couleur}][b]${fmt(Math.abs(t.net))} cm²[/b][/color] pour notre alliance.`);
                lignes.push(`[center][color=${couleur}][b]Bilan : ${formatCourt(t.net)}[/b][/color][/center]`);
            } else if (t.butin > 0 || t.vol > 0) {
                lignes.push('[center][b]Bilan équilibré[/b][/center]');
            } else {
                lignes.push('Aucune prise de TdC comptabilisée.');
            }
            copyText(lignes.join('\n'), document.getElementById('tdc-copy'), 'Copier Bilan');
        }
        function copyDetail(parAuteur, bouton) {
            if (!last) return;
            const t = last.totals;
            const liste = parAuteur ? last.players : last.targets;
            const titre = parAuteur
                ? 'Bilan des prises de TdC par auteur du post'
                : 'Bilan des prises de TdC par joueur cité';
            const libelle = parAuteur ? 'Copier par auteur' : 'Copier par joueur';
            const floods = n => `${n} flood${n > 1 ? 's' : ''}`;
            const bilanColore = n => {
                if (n === 0) return '[b]Bilan équilibré[/b]';
                const couleur = n > 0 ? '#008000' : '#FF0000';
                return `[color=${couleur}][b]${signed(n)} cm²[/b][/color]`;
            };
            const lignes = [ `[center][color=#F54927][b]${titre}[/b][/color][/center]`];
            for (const r of liste) {
                if (r.butin === 0 && r.vol === 0) continue;
                const nom = r.name || 'Joueur non identifié';
                const alliance = parAuteur && r.tag ? ` [${r.tag}]` : '';
                if (parAuteur) {
                    lignes.push(`[b]${nom}${alliance}[/b]`);
                    if (r.butin > 0) { lignes.push(`Terrain pris : ${fmt(r.butin)} cm²`); }
                    if (r.vol > 0) { lignes.push(`Terrain perdu : ${fmt(r.vol)} cm²`); }
                    lignes.push(`Bilan : ${bilanColore(r.net)} (${floods(r.n)})`);
                } else { lignes.push(`[b]${nom}[/b] : ${bilanColore(r.net)} (${floods(r.n)})`); }
                lignes.push('');
            }
            if (t.butin === 0 && t.vol === 0) { lignes.push('Aucune prise de TdC comptabilisée.');
            } else { lignes.push(`[center][b]Bilan total :[/b] ${bilanColore(t.net)} (${floods(t.floods)})[/center]`); }
            copyText(lignes.join('\n'), bouton, libelle);
        }
        function openPanel() {
            var p = document.getElementById('tdc-panel');
            if (!p) {
                p = document.createElement('div');
                p.id = 'tdc-panel';
                p.innerHTML = ` <div id="tdc-body" class="fz-corps tdc-body"></div> <div class="fz-actions tdc-actions"> <button class="fz-bouton" id="tdc-refresh">Actualiser</button> <button class="fz-bouton" id="tdc-copy">Copier Bilan</button> </div> `;
                Analyses.contenu.appendChild(p);
                document.getElementById('tdc-refresh').onclick = lireSujet;
                document.getElementById('tdc-copy').onclick = copyTable;
                document.getElementById('tdc-body').addEventListener('click', function (e) {
                    const bouton = e.target.closest('.tdc-copy-detail');
                    if (!bouton) return;
                    e.preventDefault();
                    e.stopPropagation();
                    if (bouton.id === 'tdc-copy-auteurs') { copyDetail(true, bouton);
                    } else if (bouton.id === 'tdc-copy-cibles') { copyDetail(false, bouton); }
                });
                document.getElementById('tdc-body').addEventListener('change', function (e) {
                if (e.target.id === 'tdc-nous') { nous = e.target.value; ecrireNous('t:' + nous); draw(); return; }
                if (e.target.matches('.tdc-affiliation')) { const cle = Commun.norm(e.target.dataset.pseudo); if (e.target.value === 'nous') corrections.set(cle, nous); else if (e.target.value === 'autre') corrections.set(cle, '__autre__'); else corrections.delete(cle); draw(); return; }
                var i = e.target.getAttribute && e.target.getAttribute('data-i');
                if (i === null || i === undefined) return; if (e.target.checked) excluded.delete(+i); else excluded.add(+i); draw();
            });
            }
            p.hidden = false;
            if (!last) lireSujet();
        }
        function lireSujet() {
            const texte = SourceDonnees.texteForum();
            if (texte) refresh(texte);
            else document.getElementById('tdc-body').innerHTML = '<p>Ouvre un sujet sur le forum d’alliance, puis reviens sur cet onglet et touche « Actualiser ».</p>';
        }
        Analyses.enregistrer('tdc', 'Bilan TdC', openPanel, () => { last = null; posts = []; excluded = new Set(); corrections = new Map(); const corps = document.getElementById('tdc-body'); if (corps) corps.innerHTML = ''; });
    }
}

class Initialisation {
    static init() {
        if (window.top !== window.self || !document.body || window.__fzAutonome_analyse) return;
        window.__fzAutonome_analyse = true;
        Commun.initialiser();
        lancer('ANALYSE', () => {
            Analyses.init();
            const chasse = FZ_ANALYSE.chasse;
            if (chasse) {
                chasse.panel.classList.add('integre');
                Analyses.contenu.append(chasse.host);
                Analyses.enregistrer('chasse', 'Analyse de chasse', chasse.montrer);
            }
            AnalyseRc.init(); BilanTdC.init();
            FZ_ANALYSE.ouvrir = (id) => { Analyses.actif = id; Analyses.ouvrir(); };
        });
    }
}
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => Initialisation.init(), { once: true });
else Initialisation.init();
}); // fin MODULE ANALYSE-RC

/* ════════════════════════════════════════════════════════════════════════════
   MODULE CONVOIS — Tableau des livraisons (sujet Tnn du forum d'alliance)
   À coller juste au-dessus du bloc « MODULE 11/11 · MENU ».
   ════════════════════════════════════════════════════════════════════════════ */
lancer('CONVOIS', function () {
  'use strict';
  if (location.pathname.toLowerCase() !== '/commerce.php' || /[?&]ID=/.test(location.search)) return;
  if (document.getElementById('fz-convois')) return;

  const num = s => parseInt(String(s).replace(/[^\d]/g, ''), 10) || 0;
  const fmt = n => n.toLocaleString('fr-FR').replace(/[\u202f\u00a0]/g, ' ');
  const CLE_FORUM = 'fz_convois_forum_id';
  let cleMemo = null;

  // ---------- Style (thème des fenêtres flottantes) ----------
  const css = `
  #fz-convois{--fond:#E2D19A;--carte:#EFE3B8;--bandeau:#525543;--rouge:#C5130F;
    font-family:Verdana,sans-serif;font-size:11px;color:#2b2b1f;background:var(--fond);
    border-radius:8px;box-shadow:0 3px 8px rgba(0,0,0,.35);margin:10px auto;max-width:100%;box-sizing:border-box;overflow:hidden}
  #fz-convois .cv-entete{background:var(--bandeau);color:#fff;padding:6px 10px;display:flex;
    align-items:center;justify-content:space-between;gap:8px;font-weight:bold}
  #fz-convois .cv-btn{background:var(--carte);color:#2b2b1f;border:0;border-radius:6px;
    padding:3px 8px;font:inherit;cursor:pointer}
  #fz-convois .cv-corps{padding:6px;overflow-x:auto}
  #fz-convois{-webkit-text-size-adjust:100%;text-size-adjust:100%}
  #fz-convois table,#fz-convois th,#fz-convois td{font-size:11px;line-height:1.3}
  #fz-convois .cv-barre{background:#cdbd88;border-radius:4px;height:7px;min-width:70px;margin-top:3px;overflow:hidden}
  #fz-convois .cv-barre i{display:block;height:100%;background:#5aa33f}
  #fz-convois h3{margin:0 0 6px;text-align:center;color:var(--rouge);font-size:15px}
  #fz-convois table{border-collapse:collapse;width:100%;background:var(--carte);border-radius:6px;overflow:hidden}
  #fz-convois th{background:var(--bandeau);color:#fff;padding:4px 5px;text-align:left;white-space:nowrap}
  #fz-convois td{padding:3px 5px;border-bottom:1px solid #d6c68f;overflow-wrap:anywhere}
  #fz-convois tr:nth-child(even) td{background:#e8dba6}
  #fz-convois tr.cv-tour td{background:#f3c969;font-weight:bold}
  #fz-convois td.cv-n{text-align:right;white-space:nowrap}
  #fz-convois td.cv-c{text-align:center}
  #fz-convois .cv-envoyer{background:var(--rouge);color:#fff;padding:2px 7px;border-radius:6px;text-decoration:none}
  #fz-convois tr.cv-fait td{opacity:.55}
  #fz-convois .cv-sep td{background:var(--fond)!important;height:6px;padding:0}`;
  const st = document.createElement('style');
  st.textContent = css;
  document.head.appendChild(st);

  // ---------- Conteneur ----------
  const box = document.createElement('div');
  box.id = 'fz-convois';
  box.innerHTML = '<div class="cv-entete"><span>Tour convois</span><span>' +
    '<button class="cv-btn" id="cv-refresh">Actualiser</button> ' +
    '<button class="cv-btn" id="cv-reset">Oublier</button> ' +
    '<button class="cv-btn" id="cv-toggle">Replier</button></span></div>' +
    '<div class="cv-corps" id="cv-corps">Chargement…</div>';
  const ancre = document.querySelector('#centre > table.simulateur') || document.querySelector('table.simulateur');
  if (ancre) ancre.insertAdjacentElement('afterend', box);
  else (document.querySelector('#centre') || document.body).prepend(box);
  const corps = box.querySelector('#cv-corps');
  box.querySelector('#cv-toggle').onclick = e => {
    const ferme = corps.style.display === 'none';
    corps.style.display = ferme ? '' : 'none';
    e.target.textContent = ferme ? 'Replier' : 'Déplier';
  };
  box.querySelector('#cv-refresh').onclick = () => chargerDemandes().then(charger);
  box.querySelector('#cv-reset').onclick = () => {
    if (cleMemo) { try { localStorage.removeItem(cleMemo); } catch (e) {} }
    chargerDemandes().then(charger);
  };

  // ---------- Lecture du forum via une iframe invisible ----------
  const attendre = (fn, ms) => new Promise((res, rej) => {
    const t0 = Date.now();
    (function boucle() {
      let v; try { v = fn(); } catch (e) {}
      if (v) return res(v);
      if (Date.now() - t0 > ms) return rej(new Error('Délai dépassé'));
      setTimeout(boucle, 200);
    })();
  });

  function analyser(d, id, destinataire) {
    // Post de départ
    const lignes = [];
    const post = d.querySelector('#editTopic' + id);
    if (post) {
      const c = post.cloneNode(true);
      c.querySelectorAll('span').forEach(s => s.remove());
      c.querySelectorAll('br').forEach(b => b.replaceWith('\n'));
      c.textContent.split('\n').forEach(l => {
        const m = l.match(/^\s*(\S.*?)\s*:\s*(.*)$/);
        if (!m) return;
        const pseudo = m[1].trim(), reste = m[2];
        if (/stand\s*by/i.test(reste)) { lignes.push({ pseudo, constr: 'Stand by', qte: 'X' }); return; }
        if (/boost/i.test(reste))      { lignes.push({ pseudo, constr: 'Boost',    qte: 'X' }); return; }
        const c1 = reste.match(/^\s*([A-Za-zÀ-ÿ' ]+?)\s+(\d+)\s*->\s*(\d+)\s*->\s*([\d\s\u00a0]+?)\s*T\b/);
        if (!c1) return;
        lignes.push({
          pseudo,
          constr: /entrep/i.test(c1[1]) ? 'Entrepôt' : c1[1].trim(),
          niv: c1[2] + ' → ' + c1[3],
          ok: /✔|✅|☑|\bok\b/i.test(reste),
          qte: fmt(num(c1[4])) + ' T'
        });
      });
    }
    // Mises à jour (xxx ou xxx/xxx) et messages de fin, par joueur
    const maj = {}, fini = new Set();
    const strict = /^\s*(\d[\d\s\u00a0]*?)(?:\s*\/\s*(\d[\d\s\u00a0]*?))?\s*T?\s*$/i;
    const souple = /(\d[\d\s\u00a0]*)(?:\s*\/\s*(\d[\d\s\u00a0]*))?/;
    const motFin = /ok pour moi|termin[eé]e?s?(?![a-zà-ÿ])|\bfini\b|c'est bon|\bsuivant\b|on passe|\bnext\b|\bcomplet\b|tout re[cç]u|^\s*ok\s*[.!]?\s*$/i;
    d.querySelectorAll('[id^="editMessage"]').forEach(msg => {
      const bloc = msg.closest('.messageForum');
      const a = bloc && bloc.previousElementSibling && bloc.previousElementSibling.querySelector('a');
      if (!a) return;
      const auteur = a.textContent.trim().toLowerCase();
      const c = msg.cloneNode(true);
      c.querySelectorAll('span').forEach(x => x.remove());
      const txt = c.textContent.trim().replace(/[’‘]/g, "'");
      const estFin = motFin.test(txt);
      if (estFin) fini.add(auteur);
      const m = txt.match(estFin ? strict : (auteur === destinataire.toLowerCase() ? souple : strict));
      if (!m) return;
      const v = num(m[1]);
      const cur = maj[auteur] || (maj[auteur] = { recu: null, total: null });
      if (cur.recu === null || v >= cur.recu) cur.recu = v;
      if (m[2]) cur.total = num(m[2]);
    });
    return { lignes, maj, fini };
  }

  async function lireForum() {
    const f = document.createElement('iframe');
    f.style.cssText = 'position:absolute;left:-9999px;top:0;width:600px;height:600px;border:0;visibility:hidden';
    f.src = '/alliance.php?forum_menu';
    document.body.appendChild(f);
    try {
      await new Promise((res, rej) => {
        f.onload = res;
        setTimeout(() => rej(new Error('Le forum met trop de temps à charger')), 20000);
      });
      const w = f.contentWindow, d = f.contentDocument;

      const sujets = () => [...d.querySelectorAll('[onclick*="callGetTopic"]')].map(a => {
        const m = (a.getAttribute('onclick') || '').match(/callGetTopic\((\d+)\)/);
        const t = (a.textContent || '').match(/\bT(\d+)\s*-->\s*(.+)/);
        return m && t ? { id: m[1], t: +t[1], pseudo: t[2].trim() } : null;
      }).filter(Boolean);

      // 1) liste des sujets : il faut d'abord ouvrir le bon forum
      await attendre(() => typeof w.xajax_callGetForum === 'function', 10000);
      if (!sujets().length) {
        const trouves = [...d.querySelectorAll('[onclick*="callGetForum"]')]
          .map(a => (a.getAttribute('onclick').match(/callGetForum\((\d+)\)/) || [])[1]).filter(Boolean);
        const candidats = [...new Set([localStorage.getItem(CLE_FORUM), ...trouves, '16884'].filter(Boolean))];
        let ok = false;
        for (const idF of candidats) {
          w.xajax_callGetForum(+idF);
          try { await attendre(() => sujets().length, 5000); localStorage.setItem(CLE_FORUM, idF); ok = true; break; }
          catch (e) {}
        }
        if (!ok) throw new Error('Aucun sujet « Tnn --> pseudo » trouvé dans le forum');
      }
      const best = sujets().reduce((a, b) => (b.t > a.t ? b : a));

      // 2) contenu du sujet
      w.xajax_callGetTopic(+best.id);
      await attendre(() => d.querySelector('#editTopic' + best.id), 10000);
      await new Promise(r => setTimeout(r, 400));
      return { sujet: best, ...analyser(d, best.id, best.pseudo) };
    } finally {
      f.remove();
    }
  }

  async function idJoueur(pseudo) {
    try {
      const r = await fetch('/Membre.php?Pseudo=' + encodeURIComponent(pseudo), { credentials: 'same-origin' });
      const m = (await r.text()).match(/commerce\.php\?ID=(\d+)/);
      return m ? m[1] : null;
    } catch (e) { return null; }
  }

  // ---------- Affichage ----------
  async function charger() {
    corps.textContent = 'Chargement…';
    try {
      const { sujet, lignes, maj, fini } = await lireForum();
      // Mémoire locale : garde les « ok » et les plus gros chiffres même si les messages sont effacés
      cleMemo = 'fz_convois_memo_' + sujet.id;
      let memo = {};
      try { memo = JSON.parse(localStorage.getItem(cleMemo)) || {}; } catch (e) {}
      (memo.fini || []).forEach(k => fini.add(k));
      Object.keys(memo.maj || {}).forEach(k => {
        const o = memo.maj[k], c = maj[k] || (maj[k] = { recu: null, total: null });
        if (o.recu !== null && (c.recu === null || o.recu > c.recu)) c.recu = o.recu;
        if (!c.total && o.total) c.total = o.total;
      });
      try { localStorage.setItem(cleMemo, JSON.stringify({ fini: [...fini], maj })); } catch (e) {}
      if (!lignes.length) { corps.textContent = 'Sujet T' + sujet.t + ' trouvé, mais aucune ligne lue.'; return; }
      const dest = sujet.pseudo.toLowerCase();
      const cle = l => l.pseudo.toLowerCase();
      // Livraison terminée : message de fin, ou reçu >= total
      const termine = l => {
        if (l.qte === 'X') return false;
        const u = maj[cle(l)];
        const tot = (u && u.total) || num(l.qte);
        return !!l.ok || fini.has(cle(l)) || !!(u && u.recu !== null && tot && u.recu >= tot);
      };
      // Joueur en cours : à partir du joueur du titre, premier qui n'a pas terminé
      const liste = lignes.filter(l => l.qte !== 'X');
      let debut = liste.findIndex(l => cle(l) === dest);
      if (debut < 0) debut = 0;
      let courant = null;
      for (let i = debut; i < liste.length; i++) { if (!termine(liste[i])) { courant = liste[i]; break; } }
      const actif = l => !termine(l) && (l === courant || !!maj[cle(l)]);
      const ids = {};
      await Promise.all(lignes.filter(actif).map(async l => { ids[cle(l)] = await idJoueur(l.pseudo); }));
      const suffixe = !courant ? ' – tout est livré'
        : (cle(courant) !== dest ? ' – tour de ' + courant.pseudo : '');

      const rows = lignes.map((l, i) => {
        const k = cle(l);
        const fait = termine(l);
        const tour = actif(l);
        const u = maj[k];
        const sep = (i > 0 && lignes[i - 1].constr !== l.constr &&
          ['Entrepôt', 'Boost', 'Stand by'].includes(l.constr)) ? '<tr class="cv-sep"><td colspan="5"></td></tr>' : '';
        const txtRecu = (tour || fait)
          ? (u && u.recu !== null ? fmt(u.recu) + (u.total ? ' / ' + fmt(u.total) : '') + ' T' : '—') : 'x';
        const totalT = (u && u.total) || num(l.qte);
        const pct = fait ? 100 : (totalT && u && u.recu !== null ? Math.min(100, Math.round(u.recu / totalT * 100)) : 0);
        const barre = (tour || fait) && totalT
          ? '<div class="cv-barre"><i style="width:' + pct + '%"></i></div>' + pct + ' %' : '';
        const envoi = fait ? '✔'
          : tour
            ? (ids[k] ? '<a class="cv-envoyer" href="/commerce.php?ID=' + ids[k] + '">Envoyer</a>'
                      : '<a class="cv-envoyer" href="/Membre.php?Pseudo=' + encodeURIComponent(l.pseudo) + '">Fiche</a>')
            : 'x';
        return sep + '<tr class="' + (fait ? 'cv-fait' : tour ? 'cv-tour' : '') + '"><td>' + l.pseudo + '</td><td>' + l.constr + (l.niv ? ' ' + l.niv : '') +
          '</td><td class="cv-n">' + l.qte + '</td><td class="cv-n">' + txtRecu + barre + '</td><td class="cv-c">' + envoi + '</td></tr>';
      }).join('');

      corps.innerHTML = '<h3>T' + sujet.t + ' → ' + sujet.pseudo + suffixe + '</h3><table><thead><tr>' +
        '<th>Pseudo</th><th>Construction</th><th>À livrer</th><th>Reçu</th><th>Envoi</th></tr></thead><tbody>' +
        rows + '</tbody></table>';
    } catch (e) {
      corps.textContent = 'Erreur : ' + e.message;
      console.error('[CONVOIS]', e);
    }
  }
  // <parseur>
  const norme = s => String(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]/g, '');
  const dec = s => parseFloat(String(s).replace(/[ \u00a0]/g, '').replace(',', '.')) || 0;
  const NB = '(\\d[\\d \\u00a0]*(?:[.,]\\d+)?)';
  const reNb = (suite, opt) => new RegExp(NB + suite, opt || 'i');

  // Lit les messages du sujet « Demande convois… » : qui demande quoi, et où en est la livraison
  function analyserDemandes(msgs) {
    const auteurs = new Map(), joueurs = new Map();
    msgs.forEach(m => { const k = norme(m.auteur); if (k && !auteurs.has(k)) auteurs.set(k, m.auteur); });
    const trouverNom = mot => {
      const k = norme(mot);
      if (k.length < 3) return null;
      for (const c of auteurs.keys()) if (c === k || c.startsWith(k)) return c;
      return null;
    };
    const joueur = c => {
      if (!joueurs.has(c)) joueurs.set(c, { nom: auteurs.get(c), constr: '', total: 0, recu: null, reste: null, fini: false, auto: false, dernier: '', date: '' });
      return joueurs.get(c);
    };
    const majReste = j => { j.reste = j.total && j.recu !== null ? Math.max(0, j.total - j.recu) : j.reste; };
    const poserRecu = (j, v) => { j.recu = v; majReste(j); };
    const poserReste = (j, r) => { j.reste = r; if (j.total) j.recu = Math.max(0, j.total - r); };
    const poserTotal = (j, t) => { j.total = t; majReste(j); };
    const trace = (j, m, texte) => { j.dernier = texte.slice(0, 60); j.date = m.date || ''; };

    msgs.forEach(m => {
      const c = norme(m.auteur);
      const txt = String(m.texte).replace(/[\u00a0\u202f]/g, ' ').replace(/[’‘]/g, "'").trim();
      if (!c || !txt) return;
      const propres = [];
      // Lignes du type « Pavier +11T livré », « Befree reste 1T », « Befree fini » (écrites par un coordinateur)
      txt.split(/\n+/).map(l => l.trim()).filter(Boolean).forEach(l => {
        const mm = l.match(/^(\S+)\s+(.+)$/);
        const cible = mm && trouverNom(mm[1]);
        if (cible && /livr[eé]|\breste\b|\bfini\b|termin[eé]/i.test(mm[2])) {
          const j = joueur(cible), q = mm[2].match(reNb('\\s*T\\b'));
          if (/livr[eé]/i.test(mm[2]) && q) { poserRecu(j, (j.recu || 0) + dec(q[1])); }
          else if (/\breste\b/i.test(mm[2]) && q) { poserReste(j, dec(q[1])); }
          else if (/\bfini\b|termin[eé]/i.test(mm[2])) { j.fini = true; }
          trace(j, m, l);
          return;
        }
        propres.push(l);
      });
      const t = propres.join('\n');
      if (!t) return;
      let j = joueurs.get(c) || null;
      const get = () => j || (j = joueur(c));

      // Demande : construction + quantité
      let constr = '', total = 0;
      const niv = t.match(/^(.*?)\s*niveau\s*(\d+)/im);
      const pour = t.match(reNb('\\s*T\\s+pour\\s+(?:un |une |le |la |l\')?(.+)$', 'im'));
      const faire = t.match(/pour\s+faire\s+(?:un|une)\s+(.+?)\s+à\s+\d/i);
      if (niv) constr = ((niv[1] || '').trim() + ' niveau ' + niv[2]).trim();
      else if (pour) constr = pour[2].trim();
      else if (faire) constr = faire[1].trim();
      const mat = t.match(/mat[eé]riaux\s*:?\s*(\d[\d ]*(?:[.,]\d+)?)/i);
      if (mat) { const v = dec(mat[1]); total = v >= 1e6 ? v / 1e12 : v; }
      else {
        for (const l of t.split('\n')) {
          if (/j'ai|d[eé]j[aà]|reste|livr|\//i.test(l)) continue;
          const q = l.match(reNb('\\s*T\\b'));
          if (q) { total = dec(q[1]); break; }
        }
        if (!total && faire) total = dec(t.match(reNb('\\s*T\\b'))[1]);
      }
      if (constr && total) { const x = get(); x.constr = constr; poserTotal(x, total); trace(x, m, t.replace(/\s+/g, ' ')); }

      // Avancement donné par le joueur lui-même
      const prog = t.match(reNb('\\s*(?:T\\s*)?\\/\\s*' + NB + '\\s*T?', 'i'));
      const deja = t.match(/j'ai\s+(?:d[eé]j[aà]\s+)?(\d[\d ]*(?:[.,]\d+)?)\s*T/i);
      const seul = t.match(/^\s*(\d[\d ]*(?:[.,]\d+)?)\s*T?\s*$/i);
      const rest = t.match(/\breste\s+(\d[\d ]*(?:[.,]\d+)?)\s*T/i);
      if (prog) { const x = get(); poserTotal(x, dec(prog[2])); poserRecu(x, dec(prog[1])); trace(x, m, t.replace(/\s+/g, ' ')); }
      else if (seul) { const x = get(); poserRecu(x, dec(seul[1])); trace(x, m, t); }
      else if (deja && j) { poserRecu(j, dec(deja[1])); }
      else if (rest && j) { poserReste(j, dec(rest[1])); trace(j, m, t.replace(/\s+/g, ' ')); }
      if (j && /\b(mon|son) stock\b/i.test(t)) { j.auto = true; }
      if (joueurs.has(c) && /\bfini\b|termin[eé]|merci [àa] tous|tout (?:est )?re[cç]u/i.test(t)) { joueurs.get(c).fini = true; trace(joueurs.get(c), m, t.replace(/\s+/g, ' ')); }
    });

    return [...joueurs.values()].filter(x => x.total || x.constr).map(x => {
      const reste = x.reste !== null ? x.reste : (x.total ? Math.max(0, x.total - (x.recu || 0)) : null);
      const fait = x.fini || x.auto || !!(x.total && x.recu !== null && x.recu >= x.total * 0.995);
      return { ...x, reste: fait ? 0 : reste, termine: fait };
    });
  }
  // </parseur>

  // ---------- Demandes de convois (sujet « Demande convois… ») ----------
  const CLE_FORUM_DEM = 'fz_convois_forum_demandes';
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const tonnes = n => (Math.round(n * 10) / 10).toLocaleString('fr-FR').replace(/[\u202f\u00a0]/g, ' ') + ' T';

  const stDem = document.createElement('style');
  stDem.textContent = css.replace(/#fz-convois/g, '#fz-demandes') + `
  #fz-demandes .cv-src{color:#6b6644;font-size:10px;margin-top:2px}
  #fz-demandes summary{cursor:pointer;margin:6px 2px;font-weight:bold}
  #fz-demandes .cv-total{text-align:center;margin:0 0 6px;font-weight:bold}`;
  document.head.appendChild(stDem);

  const boxDem = document.createElement('div');
  boxDem.id = 'fz-demandes';
  boxDem.innerHTML = '<div class="cv-entete"><span>Convois pour évolutions annexes</span><span>' +
    '<button class="cv-btn" id="dm-refresh">Actualiser</button> ' +
    '<button class="cv-btn" id="dm-toggle">Replier</button></span></div>' +
    '<div class="cv-corps" id="dm-corps">Chargement…</div>';
  box.insertAdjacentElement('beforebegin', boxDem);
  const corpsDem = boxDem.querySelector('#dm-corps');
  boxDem.querySelector('#dm-toggle').onclick = e => {
    const ferme = corpsDem.style.display === 'none';
    corpsDem.style.display = ferme ? '' : 'none';
    e.target.textContent = ferme ? 'Replier' : 'Déplier';
  };
  boxDem.querySelector('#dm-refresh').onclick = () => chargerDemandes();

  async function lireDemandes() {
    const f = document.createElement('iframe');
    f.style.cssText = 'position:absolute;left:-9999px;top:0;width:600px;height:600px;border:0;visibility:hidden';
    f.src = '/alliance.php?forum_menu';
    document.body.appendChild(f);
    try {
      await new Promise((res, rej) => {
        f.onload = res;
        setTimeout(() => rej(new Error('Le forum met trop de temps à charger')), 20000);
      });
      const w = f.contentWindow, d = f.contentDocument;
      const titres = () => [...d.querySelectorAll('[onclick*="callGetTopic"]')].map(a => {
        const m = (a.getAttribute('onclick') || '').match(/callGetTopic\((\d+)\)/);
        return m ? { id: m[1], titre: (a.textContent || '').trim() } : null;
      }).filter(Boolean);
      const trouver = () => titres().find(s => /demande\s+convois/i.test(s.titre));

      await attendre(() => typeof w.xajax_callGetForum === 'function', 10000);
      let sujet = trouver();
      if (!sujet) {
        const vus = [...d.querySelectorAll('[onclick*="callGetForum"]')]
          .map(a => (a.getAttribute('onclick').match(/callGetForum\((\d+)\)/) || [])[1]).filter(Boolean);
        const candidats = [...new Set([localStorage.getItem(CLE_FORUM_DEM), localStorage.getItem(CLE_FORUM), ...vus, '16884'].filter(Boolean))];
        for (const idF of candidats) {
          w.xajax_callGetForum(+idF);
          try { sujet = await attendre(trouver, 4000); } catch (e) { continue; }
          try { localStorage.setItem(CLE_FORUM_DEM, idF); } catch (e) {}
          break;
        }
      }
      if (!sujet) throw new Error('Sujet « Demande convois… » introuvable dans le forum');

      w.xajax_callGetTopic(+sujet.id);
      await attendre(() => d.querySelector('#editTopic' + sujet.id), 10000);
      await new Promise(r => setTimeout(r, 400));
      const msgs = [];
      d.querySelectorAll('[id^="editMessage"]').forEach(msg => {
        const bloc = msg.closest('.messageForum');
        const ent = bloc && bloc.previousElementSibling;
        const a = ent && ent.querySelector('a');
        if (!a) return;
        const c = msg.cloneNode(true);
        c.querySelectorAll('span').forEach(x => x.remove());
        c.querySelectorAll('br').forEach(b => b.replaceWith('\n'));
        const date = (ent.textContent.match(/\d{1,2}\s+[^\s\d]+\.?(?:\s+\d{4})?\s+à\s+\d{1,2}h\d{2}/) || [''])[0];
        msgs.push({ auteur: a.textContent.trim(), texte: c.textContent.trim(), date });
      });
      return { sujet, msgs };
    } finally {
      f.remove();
    }
  }

  async function chargerDemandes() {
    corpsDem.textContent = 'Chargement…';
    try {
      const { sujet, msgs } = await lireDemandes();
      const liste = analyserDemandes(msgs);
      if (!liste.length) { corpsDem.textContent = 'Sujet « ' + sujet.titre + ' » trouvé, mais aucune demande reconnue.'; return; }
      const encoursIds = liste.filter(x => !x.termine);
      const ids = {};
      await Promise.all(encoursIds.map(async x => { ids[x.nom] = await idJoueur(x.nom); }));
      const envoi = x => '<div style="margin-top:4px">' + (ids[x.nom]
        ? '<a class="cv-envoyer" href="/commerce.php?ID=' + ids[x.nom] + '">Envoyer</a>'
        : '<a class="cv-envoyer" href="/Membre.php?Pseudo=' + encodeURIComponent(x.nom) + '">Fiche</a>') + '</div>';
      const ligne = x => {
        const pct = x.total ? Math.min(100, Math.round((x.recu || 0) / x.total * 100)) : 0;
        const etat = x.auto ? 'Stock perso' : x.termine ? 'Terminé' : (x.recu === null ? 'Rien reçu' : pct + ' %');
        const src = x.dernier ? '<div class="cv-src">' + esc(x.date ? x.date + ' · ' : '') + '« ' + esc(x.dernier) + ' »</div>' : '';
        return '<tr class="' + (x.termine ? 'cv-fait' : '') + '"><td>' + esc(x.nom) + '</td><td>' + esc(x.constr || '—') + src +
          '</td><td class="cv-n">' + (x.total ? tonnes(x.recu || 0) + ' / ' + tonnes(x.total) : '—') +
          '<div class="cv-barre"><i style="width:' + pct + '%"></i></div>' + etat + '</td>' +
          '<td class="cv-n">' + (x.termine ? '✔' : (x.reste !== null ? tonnes(x.reste) : '—') + envoi(x)) + '</td></tr>';
      };
      const tete = '<table><thead><tr><th>Joueur</th><th>Construction</th><th>Avancement</th><th>Reste</th></tr></thead><tbody>';
      const encours = liste.filter(x => !x.termine), finis = liste.filter(x => x.termine);
      const resteTotal = encours.reduce((a, x) => a + (x.reste || 0), 0);
      corpsDem.innerHTML = '<h3>' + (encours.length ? encours.length + ' demande(s) en cours' : 'Tout est livré') + '</h3>' +
        (encours.length ? '<div class="cv-total">Reste à livrer : ' + tonnes(resteTotal) + '</div>' + tete + encours.map(ligne).join('') + '</tbody></table>' : '') +
        (finis.length ? '<details><summary>Terminées (' + finis.length + ')</summary>' + tete + finis.map(ligne).join('') + '</tbody></table></details>' : '');
    } catch (e) {
      corpsDem.textContent = 'Erreur : ' + e.message;
      console.error('[CONVOIS demandes]', e);
    }
  }

  chargerDemandes().then(charger);
}); // fin MODULE CONVOIS

/* ════════════════════════════════════════════════════════════════════════════
   MODULE LANCEUR-CHASSES — Lanceur de chasses (page Ressources, serveur s1)
   Adapté d’Outiiil (Hraesvelg, bdienot, LesageNils), GPL-3.0.
   https://github.com/LesageNils/Outiiil — calculs basés sur le lanceur de Calystène.
   FZ_CHASSE (moteur de calcul) sert aussi à l’onglet Chasse du module SIMULATEUR.
   ════════════════════════════════════════════════════════════════════════════ */
const FZ_CHASSE = (function () {
    'use strict';
    const NOM_UNITE = ["Ouvrière", "Jeune Soldate Naine", "Soldate Naine", "Naine d’Élite", "Jeune Soldate", "Soldate", "Concierge", "Concierge d’Élite", "Artilleuse", "Artilleuse d’Élite", "Soldate d’Élite", "Tank", "Tank d’Élite", "Tueuse", "Tueuse d’Élite"];
    const ATT_UNITE = [-1, 3, 5, 7, 10, 15, 1, 1, 30, 35, 24, 55, 80, 50, 55];
    const RATIO_CHASSE = [1, 2, 3, 4, 5, 6, 6.5, 7, 7.5, 8, 8.5, 9, 10];
    const PERTE_MIN_CHASSE = [0.103971824, 0.066805442, 0.036854146, 0.014477073, 0.010067247, 0.008361713, 0.00751662, 0.007060666, 0.006692853, 0.006402339, 0.006090569, 0.0057788, 0.005080623];
    const PERTE_MOY_CHASSE = [0.14183641, 0.089382202, 0.065595625, 0.037509208, 0.024982573, 0.018532185, 0.014281932, 0.011725921, 0.010437083, 0.009834768, 0.009339662, 0.008844556, 0.008502895];
    const PERTE_MAX_CHASSE = [0.33333334, 0.176739357, 0.113191158, 0.08245817, 0.051342954, 0.036955988, 0.03395735, 0.032083615, 0.026461955, 0.024588162, 0.021774264, 0.018960366, 0.017190797];
    const ORDRE_UNITE_CHASSE = [10, 3, 4, 1, 12, 7, 5, 13, 11, 9, 8, 6, 2];
    const ORDRE_XP_CHASSE = [10, 3, 4, 1, 12, 7, 5];
    const REPLIQUE_CHASSE = [0, 0, 0, 0.016, 0.093, 0.345, 0.577777778, 0.753, 0.837, 0.874, 0.937, 0.96, 0.989];
    const NOM_RAC_UNITE = ["Ouvrière", "JSN", "SN", "NE", "JS", "S", "C", "CE", "A", "AE", "SE", "Tk", "TkE", "Tu", "TuE"];
    const NOM_UNITES = ["Ouvrières", "Jeunes Soldates Naines", "Soldates Naines", "Naines d’Elites", "Jeunes Soldates", "Soldates", "Concierges", "Concierges d’élites", "Artilleuses", "Artilleuses d’élites", "Soldates d’élites", "Tanks", "Tanks d’élites", "Tueuses", "Tueuses d’élites"];
    const ORDRE_ENVOI = [0, 1, 2, 3, 4, 5, 7, 8, 9, 10, 12, 13, 11, 6];
    const format = n => Math.round(n).toLocaleString('fr-FR');
    const doc = html => new DOMParser().parseFromString(html, 'text/html');
    const normaliser = s => String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[’`´]/g, "'").replace(/s\b/g, '').replace(/\s+/g, ' ').trim();
    const indexUnite = s => NOM_UNITE.findIndex((nom, i) => [nom, NOM_UNITES[i], NOM_RAC_UNITE[i]].some(n => normaliser(n) === normaliser(s))) - 1;
    const pause = ms => new Promise(r => setTimeout(r, ms));
    function entier(n, nom) {
        if (!Number.isSafeInteger(n) || n < 0) throw new Error(`${nom} : valeur hors limites.`);
        return n;
    }
    function lire(s, nom, auto = false) {
        const v = String(s ?? '').trim().replace(/\s/g, '');
        if (!v && auto) return 0;
        if (!/^\d+$/.test(v)) throw new Error(`${nom} : entier positif ou nul attendu.`);
        return entier(Number(v), nom);
    }
    function lireJeu(s, nom) {
        return lire(String(s).trim().replace(/^niveau\s*:?\s*/i, '').replace(/\s*cm[²2]\s*$/i, ''), nom);
    }
    function attaqueBase(unites) {
        return entier(unites.reduce((s, n, i) => s + n * ATT_UNITE[i + 1], 0), 'Attaque de base');
    }
    function attaque(unites, profil) {
        const base = attaqueBase(unites);
        return entier(base + Math.round(base * profil[2] / 10), 'Attaque totale');
    }
    function difficultes(tdc, nombre, hf) {
        entier(tdc + nombre * hf, 'Terrain final');
        return Array.from({ length: nombre }, (_, i) => {
            const depart = tdc + hf * i;
            const d = (hf + depart * 0.01) * Math.pow(1.04, Math.round(Math.log(depart / 50) / Math.log(Math.pow(10, 0.1)))) * 3;
            if (!(d > 0) || !Number.isFinite(d)) throw new Error('Difficulté invalide.');
            return d;
        });
    }
    function pertes(d, ratio, profil, table) {
        return d * table[RATIO_CHASSE.indexOf(ratio)] / (10 + profil[1]) * 10;
    }
    function jsnRequis(d, ratio, profil, margePct = 0) {
        return Math.ceil(pertes(d, ratio, profil, PERTE_MAX_CHASSE) * (1 + margePct / 100));
    }
    function partager(n, poids) {
        const total = poids.reduce((a, b) => a + b, 0);
        let cumul = 0, places = 0;
        return poids.map((p, i) => {
            cumul += p;
            const fin = i === poids.length - 1 ? n : Math.max(places, Math.min(n, Math.floor(n * (cumul / total))));
            const part = fin - places;
            places = fin;
            return part;
        });
    }
    function valider(lignes, stock, ds, ratio, profil, margePct = 0) {
        return lignes.length === ds.length && lignes.every((l, i) => l.length === 14 && l.every(n => Number.isSafeInteger(n) && n >= 0) && l[0] >= jsnRequis(ds[i], ratio, profil, margePct) && attaque(l, profil) / ds[i] >= ratio) && stock.every((n, u) => lignes.reduce((s, l) => s + l[u], 0) === n);
    }
    function repartir(stock, ds, ratio, profil, xp, margePct = 0) {
        const minima = ds.map(d => jsnRequis(d, ratio, profil, margePct));
        if (minima.reduce((a, b) => a + b, 0) > stock[0]) return null;
        const base = attaqueBase(stock);
        const requis = ds.map(d => Math.ceil(d * ratio / (1 + profil[2] / 10)));
        const ordre = xp ? ORDRE_UNITE_CHASSE.filter(u => !ORDRE_XP_CHASSE.includes(u)).concat(ORDRE_XP_CHASSE, 0) : ORDRE_UNITE_CHASSE.concat(0);
        function essayer(proportionnel, repartirXp) {
            const restant = stock.slice();
            const lignes = minima.map(n => {
                const l = Array(14).fill(0);
                l[0] = n;
                restant[0] -= n;
                return l;
            });
            const objectifs = proportionnel ? partager(base, ds).map((n, i) => Math.max(n, requis[i])) : requis;
            if (repartirXp) {
                for (const u of ORDRE_XP_CHASSE) {
                    const parts = partager(stock[u], ds);
                    for (let i = 0; i < ds.length; i++) {
                        const n = Math.min(parts[i], restant[u], Math.max(0, Math.floor((objectifs[i] - attaqueBase(lignes[i])) / ATT_UNITE[u + 1])));
                        lignes[i][u] += n;
                        restant[u] -= n;
                    }
                }
            }
            for (let i = ds.length - 1; i >= 0; i--) {
                let manque = objectifs[i] - attaqueBase(lignes[i]);
                for (const arrondi of [Math.floor, Math.ceil]) {
                    for (const u of ordre) {
                        if (manque <= 0) break;
                        const n = Math.min(restant[u], arrondi(manque / ATT_UNITE[u + 1]));
                        lignes[i][u] += n;
                        restant[u] -= n;
                        manque -= n * ATT_UNITE[u + 1];
                    }
                }
                if (attaque(lignes[i], profil) / ds[i] < ratio) return null;
            }
            for (let u = 0; u < 14; u++) {
                const parts = partager(restant[u], ds);
                for (let i = 0; i < ds.length; i++) lignes[i][u] += parts[i];
            }
            return valider(lignes, stock, ds, ratio, profil, margePct) ? lignes : null;
        }
        function proportionnelle() {
            const lignes = minima.map(n => [n, ...Array(13).fill(0)]);
            for (let u = 0; u < 14; u++) {
                const parts = partager(stock[u] - (u === 0 ? minima.reduce((a, b) => a + b, 0) : 0), ds);
                parts.forEach((n, i) => { lignes[i][u] += n; });
            }
            return valider(lignes, stock, ds, ratio, profil, margePct) ? lignes : null;
        }
        return essayer(true, xp) || essayer(false, xp) || proportionnelle();
    }
    function calculer(stock, tdc, ratio, fixNb, fixHf, reste, profil, xp, margePct = 0) {
        if (!tdc || !RATIO_CHASSE.includes(ratio) || reste < 1 || fixNb > reste || !attaque(stock, profil)) throw new Error('Terrain, armée, ratio ou nombre de chasses invalide.');
        const puissance = attaque(stock, profil);
        function evaluer(n, hf) {
            if (hf < 1 || hf > Math.floor((Number.MAX_SAFE_INTEGER - tdc) / n)) return null;
            const ds = difficultes(tdc, n, hf);
            if (puissance / ds.reduce((s, d) => s + d, 0) < ratio) return null;
            const lignes = repartir(stock, ds, ratio, profil, xp, margePct);
            return lignes ? { nb: n, hf, ds, lignes } : null;
        }
        let maximum = fixNb || reste;
        if (!fixNb && !fixHf) {
            maximum = 1;
            const reference = Math.max(1, Math.round(tdc * 0.3));
            while (maximum < reste && evaluer(maximum + 1, reference)) maximum++;
        }
        for (let n = maximum; n >= (fixNb || 1); n--) {
            if (fixHf) {
                const p = evaluer(n, fixHf);
                if (p) return p;
                continue;
            }
            let meilleur = evaluer(n, 1);
            if (!meilleur) continue;
            let bas = 1, haut = Math.floor((Number.MAX_SAFE_INTEGER - tdc) / n);
            while (bas < haut) {
                const milieu = bas + Math.ceil((haut - bas) / 2);
                const p = evaluer(n, milieu);
                if (p) {
                    meilleur = p;
                    bas = milieu;
                } else haut = milieu - 1;
            }
            return meilleur;
        }
        throw new Error('Aucune répartition valide trouvée : réduisez le terrain, le nombre de chasses, la marge JSN ou les JSN réservées.');
    }
    async function requete(url, options = {}) {
        const r = await fetch(url, { credentials: 'same-origin', cache: 'no-store', ...options });
        if (!r.ok) throw new Error(`${url} : HTTP ${r.status}.`);
        const html = await r.text();
        if (html.includes('Une autre action est en cours')) throw new Error(`${url} : une autre action est en cours.`);
        return html;
    }
    function lireArmee(page) {
        const stock = Array(14).fill(0), vus = new Set();
        const lignes = Array.from(page.querySelectorAll(".simulateur tr[align='center']")).slice(0, 14);
        for (const tr of lignes) {
            const label = tr.querySelector('.pas_sur_telephone');
            if (!label) continue;
            const u = indexUnite(label.textContent);
            if (u < 0) throw new Error(`Troupe non reconnue : ${label.textContent.trim()}.`);
            if (vus.has(u)) throw new Error(`Troupe en double : ${NOM_UNITE[u + 1]}.`);
            vus.add(u);
            for (const span of tr.querySelectorAll('td span')) {
                if (span.contains(label) || label.contains(span) || span.querySelector('span') || !/\d/.test(span.textContent)) continue;
                stock[u] = entier(stock[u] + lireJeu(span.textContent, NOM_UNITE[u + 1]), 'Effectif');
            }
        }
        if (vus.size !== 14) throw new Error(`Armée : ${vus.size}/14 catégories reconnues. Manquantes : ${NOM_UNITE.slice(1).filter((_, i) => !vus.has(i)).join(', ')}.`);
        return stock;
    }
    function lireProfil(page) {
        const lignes = Array.from(page.querySelectorAll('.ligneAmelioration'));
        const profil = [];
        for (const i of [1, 2, 5]) {
            const n = lignes[i]?.querySelector('.niveau_amelioration');
            if (!n) throw new Error(`Laboratoire : niveau de recherche ${i} introuvable.`);
            profil[i] = lireJeu(n.textContent, `Recherche ${i}`);
        }
        if (profil[5] > 1000) throw new Error('Niveau de vitesse de chasse incohérent.');
        return profil;
    }
    function lireRessources(page) {
        const tdc = page.querySelector('#quantite_tdc'), bloc = page.querySelector('#boite_tdc');
        if (!tdc || !bloc) throw new Error('Terrain ou boîte des chasses introuvable.');
        return { terrain: lireJeu(tdc.textContent, 'Terrain actuel'), enCours: (bloc.textContent.match(/Vos\s+chasseuses\s+vont\s+conquérir/gi) || []).length };
    }
    let dernierJeton = null;
    async function envoyerChasse(ligne, terrain) {
        const page = doc(await requete('/AcquerirTerrain.php'));
        const jetons = page.querySelectorAll('#t');
        const jeton = jetons[jetons.length - 1];
        const nom = jeton?.getAttribute('name'), valeur = jeton?.getAttribute('value');
        if (!nom || !valeur) throw new Error('AcquerirTerrain.php : dernier jeton #t introuvable ou vide. Aucun POST envoyé.');
        if (dernierJeton === valeur) throw new Error('Le serveur a retourné le jeton précédent. Aucun POST envoyé.');
        if (['ChoixArmee', 'AcquerirTerrain', ...ORDRE_ENVOI.map((_, i) => `unite${i + 1}`)].includes(nom)) throw new Error('Nom du jeton incohérent.');
        const corps = new URLSearchParams({ [nom]: valeur, ChoixArmee: '1', AcquerirTerrain: String(terrain) });
        ORDRE_ENVOI.forEach((u, i) => corps.set(`unite${i + 1}`, String(ligne[u])));
        dernierJeton = valeur;
        console.info('[Lanceur de chasses] POST AcquerirTerrain.php', { terrain, unites: ligne.slice() });
        try {
            const html = await requete('/AcquerirTerrain.php', { method: 'POST', body: corps });
            const pageRetour = doc(html);
            const texte = (pageRetour.body?.textContent || '').replace(/\s+/g, ' ');
            if (!html.includes('La chasse est lancée.') && !texte.includes('La chasse est lancée.')) {
                const messages = Array.from(pageRetour.querySelectorAll('.erreur, .error, .message, .alerte, .red, #centre strong')).map(e => e.textContent.trim()).filter(Boolean).join(' | ').slice(0, 400);
                throw new Error('Confirmation du jeu absente.' + (messages ? ` Message : ${messages}` : ' Consultez la réponse POST dans l’onglet Réseau.'));
            }
        } catch (e) {
            throw new Error(`${e.message} Envoi non confirmé : vérifiez le jeu avant toute nouvelle tentative.`);
        }
    }

    // Récapitulatif et tableau d’un plan, communs au lanceur et au simulateur.
    function rendre(p, disponible, ratio, profil, margePct, terrainActuel, delaiSec) {
        const ratios = p.lignes.map((l, i) => attaque(l, profil) / p.ds[i]);
        const total = p.ds.reduce((a, b) => a + b, 0);
        const duree = Math.round((terrainActuel + p.hf) * Math.pow(0.9, profil[5]));
        const retour = s => new Date(Date.now() + s * 1000).toLocaleString('fr-FR');
        const bouclier = p.ds.reduce((s, d) => s + jsnRequis(d, ratio, profil, margePct), 0);
        const rep = REPLIQUE_CHASSE[RATIO_CHASSE.indexOf(ratio)];
        const carte = (titre, valeur) => `<div class="fz-carte"><span>${titre}</span><strong>${valeur}</strong></div>`;
        const recap = '<div class="fz-cartes">'
            + carte('Chasses', `${p.nb} × ${format(p.hf)}`)
            + carte('Total', `${format(p.nb * p.hf)} cm²`)
            + carte('Durée', `${Math.floor(duree / 3600)} h ${Math.floor(duree % 3600 / 60)} min`)
            + carte('Par jour', `${duree > 0 ? format(p.nb * p.hf / duree * 86400) : '—'} cm²`)
            + carte('Ratio minimal', Math.min(...ratios).toFixed(3))
            + carte('Réplique 10 %', rep >= 0.2 ? `${Math.round(100 * rep)} %` : '&lt; 20 %')
            + carte('Pertes estimées', `${format(pertes(total, ratio, profil, PERTE_MOY_CHASSE))} JSN`)
            + carte('Pertes min / max', `${format(pertes(total, ratio, profil, PERTE_MIN_CHASSE))} / ${format(pertes(total, ratio, profil, PERTE_MAX_CHASSE))}`)
            + '</div>'
            + `<p class="fz-note">Bouclier JSN réservé (+${margePct} %) : <b>${format(bouclier)}</b><br>`
            + `Premier retour : ${retour(duree)}<br>Dernier retour au plus tôt : ${retour(duree + (p.nb - 1) * delaiSec)}</p>`;
        const cols = disponible.map((_, i) => i).filter(i => disponible[i]);
        const table = `<table><tr><th>Chasse</th><th>Ratio</th>${cols.map(i => `<th title="${NOM_UNITE[i + 1]}">${NOM_RAC_UNITE[i + 1]}</th>`).join('')}</tr>`
            + p.lignes.map((l, n) => `<tr data-ligne="${n}"><td>${n + 1}</td><td>${ratios[n].toFixed(3)}</td>${cols.map(i => `<td>${l[i] ? format(l[i]) : ''}</td>`).join('')}</tr>`).join('')
            + '</table>';
        return { recap, table };
    }

    return {
        NOM_UNITE, NOM_UNITES, NOM_RAC_UNITE, ATT_UNITE, RATIO_CHASSE, REPLIQUE_CHASSE,
        format, doc, indexUnite, lire, lireJeu, pause, attaque, valider, calculer, rendre,
        requete, lireArmee, lireProfil, lireRessources, envoyerChasse
    };
})();

// Thème d'origine d'Outiiil pour le lanceur et le simulateur de chasses (couleurs et bordures seulement,
// la disposition ordinateur / téléphone reste celle des modules).
function fzThemeOutiiil(r) {
    const uni = c => `linear-gradient(${c}, ${c})`;
    return `
        ${r} { --fz-fond: #d7c384; --fz-titre: #c9ad63; --fz-carte: #c9ad63; --fz-neutre: #c9ad63;
            --fz-bordure: #bd8d46; --fz-bordure-carte: #bd8d46; --fz-texte: #000; --fz-texte-secondaire: #3d3418;
            --fz-saisie: #fff; --fz-saisie-claire: #fff; --fz-succes: #dff0d8; --fz-echec: #f2dede;
            --fz-gradient-fond: ${uni('#d7c384')}; --fz-gradient-titre: ${uni('#c9ad63')}; --fz-gradient-carte: ${uni('#c9ad63')};
            --fz-gradient-bouton: ${uni('#e8e8e8')}; --fz-gradient-survol: ${uni('#f7f7f7')};
            --fz-gradient-succes: ${uni('#dff0d8')}; --fz-gradient-echec: ${uni('#f2dede')}; --fz-gradient-neutre: ${uni('#c9ad63')};
            --fz-ombre-relief: none; --fz-ombre-texte: none; --fz-ombre-creuse: inset 0 1px 2px #0003;
            --fz-ombre-panneau: 0 0 10px 3px #000; --fz-rayon-panneau: 5px; --fz-rayon-carte: 4px; --fz-rayon-bouton: 3px;
            border: 3px solid #bd8d46; font-family: inherit; }
        ${r} .fz-titre { background: none; border: 0; box-shadow: none; color: #787423; text-transform: none; font-size: var(--fz-taille-18); font-weight: 700; }
        ${r} table tr:nth-child(even) td { background: #c9ad63; }
        ${r} table th { background: none; color: #000; font-weight: 700; }
        ${r} table th, ${r} table td { border-bottom: 0; }
        ${r} .fz-bouton-primaire { background: #dff0d8; color: #3c763d; border-color: #d6e9c6; text-shadow: none; }
        ${r} .fz-bouton:hover:not(:disabled) { box-shadow: inset 0 0 10px #aba; }
        ${r} select[data-diff] { font-weight: 700; color: green; }
        ${r} select[data-diff="noir"] { color: #000; }
        ${r} select[data-diff="rouge"] { color: #c00; }
        ${r} select[data-diff="orange"] { color: #b45f00; }`;
}
// Couleur de la difficulté, comme dans Outiiil.
function fzCouleurDifficulte(select) {
    const colorer = () => {
        const v = parseFloat(select.value);
        select.dataset.diff = v <= 4 ? 'noir' : v <= 6 ? 'rouge' : v <= 7.5 ? 'orange' : 'vert';
    };
    select.addEventListener('change', colorer);
    colorer();
}

// Verrou de sécurité : mettre false pour autoriser l’envoi des chasses.
const VERROU_ENVOI_CHASSES = true;

lancer('LANCEUR-CHASSES', function () {
    'use strict';
    if (location.hostname !== 's1.fourmizzz.fr') return;
    const { RATIO_CHASSE, REPLIQUE_CHASSE, format, doc, lire, pause, attaque, valider, calculer, rendre,
        requete, lireArmee, lireProfil, lireRessources, envoyerChasse } = FZ_CHASSE;

    const CSS = `
        #lc_boite { box-sizing: border-box; max-width: 720px; margin: 12px auto; padding: var(--fz-padding); text-align: left;
            background: var(--fz-gradient-fond); color: var(--fz-texte); border: 2px solid var(--fz-bordure);
            border-radius: var(--fz-rayon-panneau); box-shadow: var(--fz-ombre-panneau); font: var(--fz-taille-texte) var(--fz-police); }
        #lc_boite * { box-sizing: border-box; }
        #lc_boite .fz-titre { display: flex; margin: 0 auto 10px; width: fit-content; }
        #lc_boite .lc-grille { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: var(--fz-espacement); margin-bottom: 8px; }
        #lc_boite label { display: flex; flex-direction: column; justify-content: flex-end; gap: 3px; font-weight: 600; }
        #lc_boite label.lc-case { flex-direction: row; justify-content: flex-start; align-items: center; margin-bottom: 8px; }
        #lc_boite input:not([type=checkbox]), #lc_boite select { width: 100%; min-height: 34px; background: var(--fz-saisie); color: var(--fz-texte);
            border: 1px solid var(--fz-bordure); border-radius: var(--fz-rayon-bouton); padding: 6px 9px; font: inherit; box-shadow: var(--fz-ombre-creuse); }
        #lc_table { overflow-x: auto; -webkit-overflow-scrolling: touch; }
        #lc_table table { width: 100%; border-collapse: collapse; font-size: var(--fz-taille-12); }
        #lc_table th, #lc_table td { border-bottom: 1px solid var(--fz-bordure); padding: 5px; text-align: right; white-space: nowrap; }
        #lc_table tr.lc-ok td { background: var(--fz-succes); color: #16220b; }
        #lc_etat { margin-top: 8px; white-space: pre-wrap; font-weight: 600; }
        @media (max-width: 650px) {
            #lc_boite { margin: 8px 4px; padding: 8px; }
            #lc_boite input:not([type=checkbox]), #lc_boite select { font-size: 16px; min-height: 38px; }
            #lc_boite .fz-actions .fz-bouton { flex: 1 1 100%; }
        }` + fzThemeOutiiil('#lc_boite') + `
        #lc_boite .lc-form { width: 100%; border-collapse: collapse; }
        #lc_boite .lc-form td { padding: 4px; }
        #lc_boite .lc-form label.lc-case { margin: 0; }
        #lc_boite .fz-cartes { display: block; width: fit-content; margin: 10px auto; }
        #lc_boite .fz-carte { display: flex; justify-content: space-between; gap: 16px; background: none; border: 0; box-shadow: none; padding: 2px 6px; }
        #lc_boite .fz-carte:nth-child(even) { background: #c9ad63; }
        #lc_boite tr.lc-ok td { background: #dff0d8; color: #3c763d; }`;

    async function initialiser() {
        if (!/^\/ressources?\.php\/?$/i.test(location.pathname) || window.top !== window.self || document.getElementById('lc_boite')) return;
        const cible = document.querySelector('#boite_tdc');
        if (!cible) return;
        fzInjecterThemeFenetres();
        const style = document.createElement('style');
        style.textContent = CSS;
        document.head.appendChild(style);
        const boite = document.createElement('div');
        boite.id = 'lc_boite';
        cible.after(boite);
        boite.textContent = 'Lanceur de chasses : chargement…';
        const ressources = lireRessources(document);
        const stock = lireArmee(doc(await requete('/Armee.php')));
        const profil = lireProfil(doc(await requete('/laboratoire.php')));
        const reste = profil[5] + 1 - ressources.enCours;
        if (reste < 1) throw new Error('Toutes les chasses disponibles sont déjà parties.');
        if (!attaque(stock, profil)) throw new Error('Aucune unité disponible.');
        boite.innerHTML = `<strong class="fz-titre">Lanceur de Chasses</strong>
            <table class="lc-form">
              <tr><td>Terrain à l’arrivée</td><td><input id="lc_tdc" inputmode="numeric" value="${ressources.terrain}"></td><td></td></tr>
              <tr><td>Nombre de chasses (max ${reste})</td><td><input id="lc_nb" inputmode="numeric" value=""></td><td><label class="lc-case"><input type="checkbox" data-auto="lc_nb" checked> Auto</label></td></tr>
              <tr><td>Terrain par chasse</td><td><input id="lc_hf" inputmode="numeric" value=""></td><td><label class="lc-case"><input type="checkbox" data-auto="lc_hf" checked> Auto</label></td></tr>
              <tr><td>Difficulté</td><td><select id="lc_diff">${RATIO_CHASSE.map((r, i) => `<option value="${r}"${r === 9 ? ' selected' : ''}>${r} (réplique 10 % : ${REPLIQUE_CHASSE[i] >= 0.2 ? Math.round(100 * REPLIQUE_CHASSE[i]) + ' %' : '&lt; 20 %'})</option>`).join('')}</select></td><td></td></tr>
              <tr><td>Garder des JSN</td><td><input id="lc_jsn" inputmode="numeric" value="0"></td><td>max : ${format(stock[0])}</td></tr>
              <tr><td>Marge sécurité JSN (%)</td><td><input id="lc_sec" inputmode="numeric" value="15"></td><td></td></tr>
              <tr><td>Intervalle entre les chasses (s)</td><td><input id="lc_int" inputmode="numeric" value="2"></td><td></td></tr>
            </table>
            <label class="lc-case"><input type="checkbox" id="lc_xp" checked> Répartir l’XP sur toutes les chasses</label>
            <div id="lc_recap"></div><div id="lc_table"></div>
            <div class="fz-actions" style="margin-top:8px">
              <button type="button" id="lc_go" class="fz-bouton fz-bouton-primaire">Envoyer toutes les chasses</button>
              <button type="button" id="lc_stop" class="fz-bouton" disabled>Arrêter</button>
            </div>
            <div id="lc_etat" role="status"></div>`;
        const $ = id => boite.querySelector(`#${id}`);
        const bouton = $('lc_go');
        fzCouleurDifficulte($('lc_diff'));
        boite.querySelectorAll('[data-auto]').forEach(c => {
            const champ = $(c.dataset.auto);
            champ.disabled = true;
            c.addEventListener('change', () => { champ.disabled = c.checked; if (c.checked) champ.value = ''; preparer(); });
        });
        const boutonStop = $('lc_stop');
        if (VERROU_ENVOI_CHASSES) bouton.textContent = '🔒 Envoi verrouillé';
        let plan = null, envoyees = 0, occupe = false, bloque = false, stopDemande = false;
        function preparer() {
            if (occupe || bloque || envoyees) return;
            plan = null;
            bouton.disabled = true;
            $('lc_table').textContent = '';
            $('lc_etat').textContent = '';
            try {
                const tdc = lire($('lc_tdc').value, 'Terrain à l’arrivée');
                const ratio = Number($('lc_diff').value);
                const fixNb = lire($('lc_nb').value, 'Nombre de chasses', true);
                const fixHf = lire($('lc_hf').value, 'Terrain par chasse', true);
                if (($('lc_nb').value.trim() && !fixNb) || ($('lc_hf').value.trim() && !fixHf)) throw new Error('Laissez vide pour le mode automatique.');
                const reserve = lire($('lc_jsn').value, 'JSN à garder');
                const margePct = lire($('lc_sec').value, 'Marge sécurité JSN (%)');
                const delaiSec = lire($('lc_int').value, 'Délai entre chaque chasse (secondes)');
                if (margePct > 500) throw new Error('Marge sécurité JSN (%) excessive (max 500 %).');
                if (delaiSec < 2) throw new Error('Délai minimal : 2 secondes.');
                if (reserve > stock[0]) throw new Error('Réserve JSN supérieure au stock.');
                const disponible = stock.slice();
                disponible[0] -= reserve;
                const p = calculer(disponible, tdc, ratio, fixNb, fixHf, reste, profil, $('lc_xp').checked, margePct);
                const vue = rendre(p, disponible, ratio, profil, margePct, ressources.terrain, delaiSec);
                $('lc_recap').innerHTML = vue.recap;
                $('lc_table').innerHTML = vue.table;
                plan = { ...p, disponible, ratio, delaiSec, reserve, margePct };
                bouton.disabled = VERROU_ENVOI_CHASSES;
            } catch (e) {
                $('lc_recap').innerHTML = '<p class="fz-alerte"></p>';
                $('lc_recap').firstChild.textContent = e.message;
                console.warn('[Lanceur de chasses] Calcul', e);
            }
        }
        boutonStop.addEventListener('click', () => {
            stopDemande = true;
            boutonStop.disabled = true;
            $('lc_etat').textContent = 'Arrêt demandé… le script s’arrêtera avant la prochaine chasse.';
        });
        bouton.addEventListener('click', async () => {
            if (VERROU_ENVOI_CHASSES || occupe || bloque) return;
            preparer();
            if (!plan) return;
            if (!confirm(`Envoyer automatiquement ${plan.nb} chasse(s) de ${format(plan.hf)} cm² avec un délai de ${plan.delaiSec} s entre chaque chasse ?`)) return;
            occupe = true;
            stopDemande = false;
            bouton.disabled = true;
            boutonStop.disabled = false;
            boite.querySelectorAll('input,select').forEach(e => { e.disabled = true; });
            const arrete = () => { $('lc_etat').textContent = `Arrêté après ${envoyees}/${plan.nb} chasse(s). Rechargez la page après vérification.`; };
            try {
                if (!valider(plan.lignes, plan.disponible, plan.ds, plan.ratio, profil, plan.margePct)) throw new Error('Plan invalide.');
                while (envoyees < plan.nb) {
                    if (stopDemande) { arrete(); break; }
                    if (envoyees > 0) {
                        for (let s = plan.delaiSec; s > 0 && !stopDemande; s--) {
                            $('lc_etat').textContent = `Pause avant chasse ${envoyees + 1}/${plan.nb} : ${s} s…`;
                            await pause(1000);
                        }
                        if (stopDemande) { arrete(); break; }
                    }
                    $('lc_etat').textContent = `Vérification de l’armée (${envoyees + 1}/${plan.nb})…`;
                    const frais = lireArmee(doc(await requete('/Armee.php')));
                    const besoin = plan.lignes.slice(envoyees).reduce((a, l) => a.map((n, u) => n + l[u]), Array(14).fill(0));
                    besoin[0] += plan.reserve;
                    if (frais.some((n, u) => n < besoin[u])) throw new Error('Effectifs insuffisants pour le plan restant.');
                    $('lc_etat').textContent = `Envoi de la chasse ${envoyees + 1}/${plan.nb}…`;
                    await envoyerChasse(plan.lignes[envoyees], plan.hf);
                    boite.querySelector(`tr[data-ligne="${envoyees}"]`)?.classList.add('lc-ok');
                    envoyees++;
                    $('lc_etat').textContent = `${envoyees}/${plan.nb} chasse(s) confirmée(s) par le jeu.`;
                }
                bloque = true;
                bouton.textContent = envoyees === plan.nb ? 'Toutes les chasses sont confirmées' : 'Envoi arrêté';
            } catch (e) {
                bloque = true;
                $('lc_etat').textContent = `${e.message}\n${envoyees}/${plan.nb} chasse(s) confirmée(s). Rechargez la page après vérification.`;
                bouton.textContent = 'Envoi arrêté';
                console.error('[Lanceur de chasses] Envoi', e);
            } finally {
                occupe = false;
                boutonStop.disabled = true;
                bouton.disabled = bloque;
            }
        });
        try {
            const xpSaved = localStorage.getItem('lc_xp');
            $('lc_xp').checked = xpSaved === null ? true : xpSaved === '1';
            $('lc_xp').addEventListener('change', e => {
                try { localStorage.setItem('lc_xp', e.target.checked ? '1' : '0'); } catch (_) {}
            });
            for (const id of ['lc_sec', 'lc_int']) {
                const v = localStorage.getItem(id);
                if (v !== null && /^\d+$/.test(v)) $(id).value = v;
                $(id).addEventListener('change', e => {
                    try { localStorage.setItem(id, e.target.value.trim()); } catch (_) {}
                });
            }
        } catch (_) {}
        boite.querySelectorAll('input:not([data-auto]),select').forEach(e => e.addEventListener('change', preparer));
        preparer();
    }
    initialiser().catch(e => {
        console.error('[Lanceur de chasses]', e);
        const boite = document.getElementById('lc_boite');
        if (boite) boite.textContent = `Lanceur de chasses : ${e.message}`;
    });
});

/* ════════════════════════════════════════════════════════════════════════════
   MODULE SIMULATEUR — Menu Alliance : onglets Combat et Chasse (aucun envoi)
   Combat : moteur adapté d’Outiiil (GPL-3.0). La réplique à 10 % compare
   l’attaque totale à la SOMME des vies du défenseur.
   ════════════════════════════════════════════════════════════════════════════ */
const FZ_COMBAT = (function () {
    'use strict';
    const VIE = [8, 10, 13, 16, 20, 30, 40, 10, 12, 27, 35, 50, 50, 55];
    const ATT = [3, 5, 7, 10, 15, 1, 1, 30, 35, 24, 55, 80, 50, 55];
    const DEF = [2, 4, 6, 9, 14, 25, 35, 15, 18, 23, 1, 1, 50, 55];
    const PONTE = [300, 450, 570, 740, 1000, 1410, 1410, 1440, 1520, 1450, 1860, 1860, 2740, 2740];
    const somme = t => t.reduce((a, b) => a + b, 0);
    const stat = (armee, table) => somme(armee.map((n, i) => n * table[i]));

    // lieu : 0 terrain, 1 dôme, 2 loge
    function vies(armee, bouclier, lieu, niveau) {
        return armee.map((n, i) => {
            const base = n * VIE[i];
            let v = base + Math.round(base * bouclier / 10);
            if (lieu === 1) v += Math.round(base * ((niveau + 2) / 20));
            if (lieu === 2) v += Math.round(base * (((niveau + 2) * 3) / 20));
            return v;
        });
    }
    function frapper(armee, vie, degats) {
        const reste = armee.slice();
        for (let i = 0; i < 14; i++) {
            if (!reste[i]) continue;
            if (vie[i] >= degats) {
                reste[i] = reste[i] * (vie[i] - degats) / vie[i];
                vie[i] -= degats;
                break;
            }
            reste[i] = 0;
            degats -= vie[i];
            vie[i] = 0;
        }
        return reste;
    }
    function simuler(att, def, o) {
        const vieAtt = vies(att, o.bouclierAtt, 0, 0), vieDef = vies(def, o.bouclierDef, o.lieu, o.niveauLieu);
        const fdf = stat(att, ATT) + Math.round(stat(att, ATT) * o.armesAtt / 10);
        const replique = fdf > somme(vieDef) ? 0.1 : 1;
        let a = att.slice(), d = def.slice();
        const tours = [];
        while (somme(vieAtt) > 0 && somme(vieDef) > 0 && tours.length < 500) {
            // mêmes arrondis qu’Outiiil
            const baseAtt = o.armesAtt ? stat(a, ATT) : Math.ceil(stat(a, ATT));
            const baseDef = o.armesDef ? stat(d, DEF) * replique : Math.ceil(stat(d, DEF) * replique);
            const coupAtt = baseAtt + baseAtt * o.armesAtt / 10;
            const coupDef = baseDef + baseDef * o.armesDef / 10;
            const d2 = frapper(d, vieDef, coupAtt);
            const a2 = frapper(a, vieAtt, coupDef);
            tours.push({ att: coupAtt, def: coupDef, perteDef: somme(d) - somme(d2), perteAtt: somme(a) - somme(a2) });
            a = a2;
            d = d2;
        }
        return { att: a.map(Math.ceil), def: d.map(Math.ceil), tours, replique, victoire: somme(d) === 0 };
    }
    function totaux(armee, bouclier, armes, lieu, niveau, defense) {
        const base = stat(armee, defense ? DEF : ATT);
        return { vie: somme(vies(armee, bouclier, lieu, niveau)), degats: base + Math.round(base * armes / 10) };
    }
    return { simuler, totaux, ponte: armee => stat(armee, PONTE) };
})();

lancer('SIMULATEUR', function () {
    'use strict';
    if (window.top !== window.self) return;
    const C = FZ_CHASSE;
    const noms = C.NOM_UNITE.slice(1), courts = C.NOM_RAC_UNITE.slice(1);
    const ICONE = 'data:image/svg+xml;utf8,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="black" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect width="16" height="20" x="4" y="2" rx="2"/><path d="M8 6h8M16 14v4M8 10h.01M12 10h.01M16 10h.01M8 14h.01M12 14h.01M8 18h.01M12 18h.01"/></svg>');
    const CSS = `
        #fz-simu-onglets { display: flex; gap: var(--fz-espacement); padding: 0 var(--fz-padding) var(--fz-padding); flex-shrink: 0; }
        #fz-simu-onglets button { flex: 1 1 0; }
        #fz-simu .fz-grille { display: grid; grid-template-columns: repeat(auto-fit, minmax(140px, 1fr)); gap: var(--fz-espacement); margin-bottom: 8px; }
        #fz-simu label { display: flex; flex-direction: column; justify-content: flex-end; gap: 3px; font-weight: 600; min-width: 0; }
        #fz-simu label.fz-case { flex-direction: row; justify-content: flex-start; align-items: center; margin-bottom: 8px; }
        #fz-simu input:not([type=checkbox]), #fz-simu select, #fz-simu textarea { width: 100%; }
        #fz-simu .fz-armees td { padding: 3px 4px; }
        #fz-simu .fz-armees td:first-child { white-space: normal; }
        #fz-simu .fz-armees input { text-align: right; }
        #fz-simu .fz-court { display: none; }
        @media (max-width: 650px) {
            #fz-simu input:not([type=checkbox]), #fz-simu select, #fz-simu textarea { font-size: 16px; }
            #fz-simu .fz-long { display: none; }
            #fz-simu .fz-court { display: inline; }
            #fz-simu .fz-grille { grid-template-columns: repeat(2, minmax(0, 1fr)); }
        }
        #fz-simu .o-simu { display: grid; grid-template-columns: minmax(0, 3fr) minmax(0, 2fr); gap: 16px; align-items: start; }
        #fz-simu .o-simu table { width: 100%; border-collapse: collapse; text-align: center; }
        #fz-simu .o-simu td, #fz-simu .o-simu th { padding: 3px; }
        #fz-simu .o-simu input[type=text] { text-align: right; min-width: 0; }
        #fz-simu .o-lien { background: none; border: 0; padding: 2px; font: inherit; font-weight: 700; color: inherit; cursor: pointer; }
        #fz-simu .o-centre { justify-content: center; margin-top: 10px; }
        #fz-avant-apres { text-align: center; font-style: italic; cursor: pointer; }
        #fz-simu .o-voile { position: absolute; inset: 0; display: flex; align-items: center; justify-content: center; padding: 10px; background: #0008; z-index: 5; }
        #fz-simu .o-voile > div { width: 100%; max-width: 560px; max-height: 100%; overflow: auto; padding: 14px; background: #d7c384; border: 3px solid #bd8d46; border-radius: 5px; text-align: center; }
        @media (max-width: 650px) { #fz-simu .o-simu { grid-template-columns: minmax(0, 1fr); } }`;
    const nom = i => `<span class="fz-long">${noms[i]}</span><span class="fz-court">${courts[i]}</span>`;
    const champ = (id, titre, valeur = 0) => `<label>${titre}<input type="text" inputmode="numeric" id="${id}" value="${valeur}"></label>`;
    let fond, panneau, profil = null, monArmee = null, mesBatiments = null;
    const $ = id => panneau.querySelector(`#${id}`);
    const nombre = (id, titre) => C.lire($(id).value, titre, true);

    async function chargerArmee() {
        if (!monArmee) monArmee = C.lireArmee(C.doc(await C.requete('/Armee.php')));
        return monArmee;
    }
    async function chargerProfil() {
        if (!profil) profil = C.lireProfil(C.doc(await C.requete('/laboratoire.php')));
        return profil;
    }
    async function chargerBatiments() {
        if (!mesBatiments) {
            const lignes = C.doc(await C.requete('/construction.php')).querySelectorAll('.ligneAmelioration');
            const niveau = i => C.lireJeu(lignes[i]?.querySelector('.niveau_amelioration')?.textContent ?? '', 'Construction');
            mesBatiments = { dome: niveau(9), loge: niveau(10) };
        }
        return mesBatiments;
    }
    function dire(id, message) {
        const zone = $(id);
        zone.innerHTML = '<p class="fz-alerte"></p>';
        zone.firstChild.textContent = message;
    }

    /* ---------- Onglet Combat ---------- */
    function lireCamp(camp) {
        return noms.map((n, i) => C.lire($(`fz-${camp}-${i}`).value, n, true));
    }
    function ecrireCamp(camp, armee) {
        armee.forEach((n, i) => { $(`fz-${camp}-${i}`).value = n || ''; });
    }
    function analyserTexte(texte) {
        const armee = Array(14).fill(0);
        let trouves = 0;
        for (const m of String(texte).replace(/[\u00a0\u202f]/g, ' ').matchAll(/(\d[\d ]*)\s*([^\d,.;:\n\t]+)/g)) {
            const u = C.indexUnite(m[2].trim());
            if (u < 0) continue;
            armee[u] += C.lire(m[1], C.NOM_UNITE[u + 1]);
            trouves++;
        }
        return trouves ? armee : null;
    }
    const lieuChoisi = () => Number(panneau.querySelector('[name="fz-lieu"]:checked').value);
    function options() {
        const lieu = lieuChoisi();
        return {
            bouclierAtt: nombre('fz-bouclier-att', 'Bouclier attaquant'), armesAtt: nombre('fz-armes-att', 'Armes attaquant'),
            bouclierDef: nombre('fz-bouclier-def', 'Bouclier défenseur'), armesDef: nombre('fz-armes-def', 'Armes défenseur'),
            lieu, niveauLieu: lieu ? nombre(lieu === 1 ? 'fz-dome' : 'fz-loge', 'Niveau du lieu') : 0
        };
    }
    function statistiques() {
        try {
            const o = options();
            const a = FZ_COMBAT.totaux(lireCamp('att'), o.bouclierAtt, o.armesAtt, 0, 0, false);
            const d = FZ_COMBAT.totaux(lireCamp('def'), o.bouclierDef, o.armesDef, o.lieu, o.niveauLieu, true);
            $('fz-vie-att').textContent = C.format(a.vie); $('fz-deg-att').textContent = C.format(a.degats);
            $('fz-vie-def').textContent = C.format(d.vie); $('fz-deg-def').textContent = C.format(d.degats);
        } catch (_) { /* saisie en cours */ }
    }
    const pluriel = i => noms[i].split(' ').map(m => m.startsWith('d’') ? m : `${m}s`).join(' ');
    const texteArmee = a => a.map((n, i) => n ? `${C.format(n)} ${n > 1 ? pluriel(i) : noms[i]}` : '').filter(Boolean).join(', ') + '.';
    function genererRC(att, def, r, o, position) {
        const f = C.format, lieux = ['Terrain de Chasse', 'fourmilière', 'Loge Impériale'];
        const coup = (v, armes) => { const base = v / (1 + armes / 10); return `<b>${f(Math.ceil(base))} (+${f(Math.ceil(v - base))})</b>`; };
        const tours = r.tours.map(t => {
            const attaque = `${coup(t.att, o.armesAtt)}`, defense = `${coup(t.def, o.armesDef)}`;
            return position
                ? `L'ennemie inflige ${attaque} dégâts à vos fourmis et en tue <b>${f(t.perteDef)}</b>.<br><br>Vous infligez ${defense} dégâts et tuez <b>${f(t.perteAtt)}</b> ennemies.<br>`
                : `Vous infligez ${attaque} dégâts et tuez <b>${f(t.perteDef)}</b> ennemies.<br>L'ennemie inflige ${defense} dégâts à vos fourmis et en tue <b>${f(t.perteAtt)}</b>.<br><br>`;
        }).join('');
        const long = r.tours.length > 1, attaquantVivant = r.att.some(Boolean);
        let fin;
        if (position) fin = attaquantVivant
            ? (long ? 'Les troupes étaient de force égale, cependant il manqua aux nôtres ce petit plus qui fait gagner la bataille.' : 'Vous venez de subir une cuisante défaite.') + '<br>Vos troupes ont échoué, l’ennemi pénètre vos défenses.'
            : (long ? 'Le combat était difficile, l’ennemi était résistant, mais votre stratégie l’a emporté.' : 'Vous n’avez fait qu’une bouchée des espions de l’ennemi ... Restez vigilant, le gros de ses troupes est sûrement déjà en route.') + '<br>Vous avez gagné cette bataille ! L’ennemie est repoussé.';
        else fin = attaquantVivant
            ? (long ? 'L’adversaire y a cru, mais vous sortez victorieux de ce combat acharné.' : 'Ecrasante victoire !<br>A peine le temps de se dégourdir les pattes qu’ils étaient tous morts ...') + '<br>Vous avez gagné cette bataille !'
            : (long ? 'Vos troupes ont été courageuses et combattantes, mais pas assez. L’ennemi se souviendra toutefois de votre passage.' : 'Vous avez infiltré l’ennemi. Les informations sont bien rentrées ... mais pas vos soldates !') + '<br>Vos troupes ont échoué.';
        const titre = position ? `Inconnu attaque votre ${lieux[o.lieu]} :` : `Vous attaquez ${o.lieu ? 'la' : 'le'} ${lieux[o.lieu]} de Inconnu :`;
        return `<b>${titre}</b><br><br>Troupes en attaque : ${texteArmee(att)}<br>Troupes en défense : ${texteArmee(def)}<br><br>${tours}${fin}`;
    }
    let dernier = null;
    function combattre() {
        try {
            const att = lireCamp('att'), def = lireCamp('def'), o = options();
            if (!att.some(Boolean) || !def.some(Boolean)) throw new Error('Le combat ne peut pas être simulé : aucune unité.');
            const r = FZ_COMBAT.simuler(att, def, o);
            dernier = { att, def, r, apres: true };
            ecrireCamp('att', r.att); ecrireCamp('def', r.def);
            statistiques();
            $('fz-avant-apres').hidden = false;
            $('fz-resultat-combat').textContent = '';
            $('fz-rapport-texte').innerHTML = genererRC(att, def, r, o, Number(panneau.querySelector('[name="fz-position"]:checked').value));
            $('fz-rapport').hidden = false;
        } catch (e) { dire('fz-resultat-combat', e.message); }
    }

    /* ---------- Onglet Chasse ---------- */
    async function chasser() {
        try {
            const p5 = nombre('fz-vc', 'Vitesse de chasse');
            const levels = [];
            levels[1] = nombre('fz-ch-bouclier', 'Bouclier');
            levels[2] = nombre('fz-ch-armes', 'Armes');
            levels[5] = p5;
            const armee = lireCamp('ch');
            const tdc = nombre('fz-ch-tdc', 'Terrain de chasse');
            const ratio = Number($('fz-ch-diff').value);
            const marge = nombre('fz-ch-marge', 'Marge JSN');
            const plan = C.calculer(armee, tdc, ratio, nombre('fz-ch-nb', 'Nombre de chasses'), nombre('fz-ch-hf', 'Terrain par chasse'), p5 + 1, levels, $('fz-ch-xp').checked, marge);
            const vue = C.rendre(plan, armee, ratio, levels, marge, tdc, 2);
            $('fz-resultat-chasse').innerHTML = vue.recap + `<div class="fz-table-scroll">${vue.table}</div>`;
        } catch (e) { dire('fz-resultat-chasse', e.message); }
    }

    const entree = (id, v = 0) => `<input type="text" inputmode="numeric" id="${id}" value="${v}">`;
    function construire() {
        fzInjecterThemeFenetres();
        const style = document.createElement('style');
        style.textContent = CSS + fzThemeOutiiil('#fz-simu');
        document.head.appendChild(style);
        fond = document.createElement('div');
        fond.className = 'fz-fond';
        panneau = document.createElement('section');
        panneau.id = 'fz-simu';
        panneau.className = 'fz-panneau';
        const tableArmees = (camps, titres) => `<table class="fz-armees"><tr><th>Unité</th>${titres.map(t => `<th>${t}</th>`).join('')}</tr>${noms.map((n, i) => `<tr><td>${nom(i)}</td>${camps.map(c => `<td><input type="text" inputmode="numeric" id="fz-${c}-${i}" aria-label="${n}"></td>`).join('')}</tr>`).join('')}</table>`;
        panneau.innerHTML = `
            <div class="fz-entete"><strong class="fz-titre">Outils d’Attaque</strong><button type="button" class="fz-bouton fz-fermer" id="fz-simu-fermer">Fermer</button></div>
            <div id="fz-simu-onglets"><button type="button" class="fz-bouton actif" data-onglet="combat">Combat</button><button type="button" class="fz-bouton" data-onglet="chasse">Chasse</button></div>
            <div class="fz-corps" data-page="combat">
              <div class="o-simu"><div>
                <div id="fz-avant-apres" hidden>Avant combat / Après combat</div>
                <table class="o-armee"><tr>
                  <th><button type="button" class="o-lien" data-moi="att">▶ Attaquant ◀</button> <button type="button" class="o-lien" data-ouvrir="att" title="Importer une armée">📋</button></th>
                  <th><button type="button" class="o-lien" id="fz-inverser" title="Échanger">⇄</button></th>
                  <th><button type="button" class="o-lien" data-ouvrir="def" title="Importer une armée">📋</button> <button type="button" class="o-lien" data-moi="def">▶ Défenseur ◀</button></th></tr>
                  ${noms.map((n, i) => `<tr><td>${entree(`fz-att-${i}`, '')}</td><td>${nom(i)}</td><td>${entree(`fz-def-${i}`, '')}</td></tr>`).join('')}
                  <tr><td id="fz-vie-att">0</td><td>❤️ Vie ❤️</td><td id="fz-vie-def">0</td></tr>
                  <tr><td id="fz-deg-att">0</td><td>⚔️ Dégât 🛡️</td><td id="fz-deg-def">0</td></tr></table>
              </div><div>
                <table class="o-niveaux"><tr><th>Attaquant</th><th></th><th>Défenseur</th></tr>
                  <tr><td>${entree('fz-bouclier-att')}</td><td>Bouclier</td><td>${entree('fz-bouclier-def')}</td></tr>
                  <tr><td>${entree('fz-armes-att')}</td><td>Armes</td><td>${entree('fz-armes-def')}</td></tr>
                  <tr><th colspan="3">Lieu</th></tr>
                  <tr><td><input type="radio" name="fz-lieu" value="0" checked></td><td>Terrain</td><td></td></tr>
                  <tr><td><input type="radio" name="fz-lieu" value="1"></td><td>Dôme</td><td>${entree('fz-dome')}</td></tr>
                  <tr><td><input type="radio" name="fz-lieu" value="2"></td><td>Loge</td><td>${entree('fz-loge')}</td></tr>
                  <tr><th colspan="3">Position</th></tr>
                  <tr><td><label class="fz-case"><input type="radio" name="fz-position" value="0" checked> Attaquant</label></td><td></td><td><label class="fz-case"><input type="radio" name="fz-position" value="1"> Défenseur</label></td></tr>
                </table>
                <div class="fz-actions o-centre"><button type="button" class="fz-bouton" id="fz-combattre">Simuler</button><button type="button" class="fz-bouton" id="fz-vider">Vider</button></div>
              </div></div>
              <div id="fz-resultat-combat" role="status"></div>
            </div>
            <div id="fz-import" class="o-voile" hidden><div>Importer une Armée
              <textarea class="fz-saisie" id="fz-texte" placeholder="1 000 Jeunes Soldates Naines, 50 Tanks"></textarea>
              <div class="fz-actions o-centre"><button type="button" class="fz-bouton" data-fermer>Annuler</button><button type="button" class="fz-bouton" id="fz-importer">Valider</button></div></div></div>
            <div id="fz-rapport" class="o-voile" hidden><div><div id="fz-rapport-texte"></div>
              <div class="fz-actions o-centre"><button type="button" class="fz-bouton" data-fermer>Fermer</button></div></div></div>
            <div class="fz-corps" data-page="chasse" hidden>
              <div class="fz-actions"><button type="button" class="fz-bouton" id="fz-ch-moi">Mon armée et mes niveaux</button></div>
              ${tableArmees(['ch'], ['Nombre'])}
              <div class="fz-grille">${champ('fz-ch-tdc', 'Terrain de chasse (cm²)', '')}
                <label>Difficulté<select id="fz-ch-diff">${C.RATIO_CHASSE.map(r => `<option${r === 9 ? ' selected' : ''}>${r}</option>`).join('')}</select></label>
                ${champ('fz-ch-nb', 'Nombre (0 = auto)')}${champ('fz-ch-hf', 'Terrain par chasse (0 = auto)')}${champ('fz-ch-bouclier', 'Bouclier')}${champ('fz-ch-armes', 'Armes')}${champ('fz-vc', 'Vitesse de chasse')}${champ('fz-ch-marge', 'Marge JSN (%)', 15)}</div>
              <label class="fz-case"><input type="checkbox" id="fz-ch-xp" checked> Répartir l’XP sur toutes les chasses</label>
              <div class="fz-actions"><button type="button" class="fz-bouton fz-bouton-primaire" id="fz-chasser">Simuler la chasse</button></div>
              <div id="fz-resultat-chasse" role="status"></div>
              <p class="fz-note">Simulation seulement : aucune chasse n’est envoyée.</p>
            </div>`;
        document.body.append(fond, panneau);
        fzCouleurDifficulte($('fz-ch-diff'));

        panneau.querySelector('#fz-simu-fermer').onclick = () => afficher(false);
        fond.onclick = () => afficher(false);
        for (const b of panneau.querySelectorAll('[data-onglet]')) {
            b.onclick = () => {
                panneau.querySelectorAll('[data-onglet]').forEach(x => x.classList.toggle('actif', x === b));
                panneau.querySelectorAll('[data-page]').forEach(p => { p.hidden = p.dataset.page !== b.dataset.onglet; });
            };
        }
        for (const b of panneau.querySelectorAll('[data-moi]')) {
            b.onclick = async () => {
                const camp = b.dataset.moi;
                try {
                    const [armee, niveaux] = await Promise.all([chargerArmee(), chargerProfil()]);
                    ecrireCamp(camp, armee);
                    $(`fz-bouclier-${camp}`).value = niveaux[1];
                    $(`fz-armes-${camp}`).value = niveaux[2];
                    if (camp === 'def') {
                        const bat = await chargerBatiments();
                        $('fz-dome').value = bat.dome;
                        $('fz-loge').value = bat.loge;
                    }
                    statistiques();
                } catch (e) { dire('fz-resultat-combat', e.message); }
            };
        }
        for (const b of panneau.querySelectorAll('[data-ouvrir]')) {
            b.onclick = () => { $('fz-import').dataset.camp = b.dataset.ouvrir; $('fz-texte').value = ''; $('fz-import').hidden = false; };
        }
        panneau.querySelectorAll('[data-fermer]').forEach(b => { b.onclick = () => { b.closest('.o-voile').hidden = true; }; });
        $('fz-importer').onclick = () => {
            try {
                const armee = analyserTexte($('fz-texte').value);
                if (!armee) throw new Error('Aucune unité reconnue dans le texte.');
                ecrireCamp($('fz-import').dataset.camp, armee);
                $('fz-resultat-combat').textContent = '';
                statistiques();
            } catch (e) { dire('fz-resultat-combat', e.message); }
            $('fz-import').hidden = true;
        };
        $('fz-inverser').onclick = () => {
            for (const id of [...noms.map((_, i) => i), 'bouclier', 'armes']) {
                const a = typeof id === 'number' ? $(`fz-att-${id}`) : $(`fz-${id}-att`);
                const d = typeof id === 'number' ? $(`fz-def-${id}`) : $(`fz-${id}-def`);
                [a.value, d.value] = [d.value, a.value];
            }
            const p = panneau.querySelector('[name="fz-position"]:not(:checked)');
            p.checked = true;
            statistiques();
        };
        $('fz-vider').onclick = () => {
            panneau.querySelectorAll('[data-page="combat"] input[type=text]').forEach(e => { e.value = /^fz-(att|def)-/.test(e.id) ? '' : 0; });
            $('fz-resultat-combat').textContent = '';
            $('fz-avant-apres').hidden = true;
            statistiques();
        };
        $('fz-avant-apres').onclick = () => {
            if (!dernier) return;
            dernier.apres = !dernier.apres;
            ecrireCamp('att', dernier.apres ? dernier.r.att : dernier.att);
            ecrireCamp('def', dernier.apres ? dernier.r.def : dernier.def);
            statistiques();
        };
        panneau.querySelector('[data-page="combat"]').addEventListener('input', statistiques);
        panneau.querySelector('[data-page="combat"]').addEventListener('change', statistiques);
        $('fz-combattre').onclick = combattre;
        $('fz-chasser').onclick = chasser;
        $('fz-ch-moi').onclick = async () => {
            try {
                const [armee, niveaux] = await Promise.all([chargerArmee(), chargerProfil()]);
                ecrireCamp('ch', armee);
                $('fz-ch-bouclier').value = niveaux[1];
                $('fz-ch-armes').value = niveaux[2];
                $('fz-vc').value = niveaux[5];
                const page = document.querySelector('#quantite_tdc') ? document : C.doc(await C.requete('/Ressources.php'));
                const tdc = page.querySelector('#quantite_tdc');
                if (tdc) $('fz-ch-tdc').value = C.lireJeu(tdc.textContent, 'Terrain actuel');
            } catch (e) { dire('fz-resultat-chasse', e.message); }
        };
    }
    function afficher(visible) {
        if (!panneau) construire();
        fond.hidden = !visible;
        panneau.hidden = !visible;
    }

    function ajouterBouton() {
        const menu = document.getElementById('menuAlliance');
        if (!menu || document.getElementById('fz_boutonSimulateur')) return;
        const modele = menu.querySelector("a.boutonMembres, a[href='alliance.php?Membres']");
        if (!modele) return;
        const li = document.createElement('li');
        const lien = document.createElement('a');
        lien.id = 'fz_boutonSimulateur';
        lien.className = 'boutonMembres';
        lien.href = '#';
        lien.dataset.fzEntree = '1';
        const icone = document.createElement('span');
        icone.style.cssText = `mask:url("${ICONE}") center/contain no-repeat;-webkit-mask:url("${ICONE}") center/contain no-repeat;min-width:18px;min-height:18px`;
        icone.style.setProperty('background', '#fff', 'important');
        lien.append(icone, 'Simulateur');
        lien.addEventListener('click', e => { e.preventDefault(); afficher(true); });
        li.appendChild(lien);
        menu.appendChild(li);
        fzCouleurSprite(modele, icone);
    }
    ajouterBouton();
    new MutationObserver(ajouterBouton).observe(document.body, { childList: true, subtree: true });
});

/* ══════════════════════════════════════════════════════════════════════
   MODULE 11/11 · MENU — Icône « Outils » dans le bandeau
   ══════════════════════════════════════════════════════════════════════ */
lancer('MENU', function () {
  'use strict';
  if (window.top !== window.self) return;

  const VERSION = '1.49.0';
  const DATE_VERSION = '';
  const URL_SCRIPT = 'https://raw.githubusercontent.com/Chutjetedis/Darkfourmis/main/boite-outils.js';
  const URL_API_COMMITS = 'https://api.github.com/repos/Chutjetedis/Darkfourmis/commits/main';
  const CLE_CACHE_LOADER = 'fz_loader_boite:boite-outils.js';

  const formaterDateFr = (isoOrMs) => {
    if (!isoOrMs) return '';
    const d = typeof isoOrMs === 'number' ? new Date(isoOrMs) : new Date(String(isoOrMs));
    if (Number.isNaN(d.getTime())) return String(isoOrMs);
    return d.toLocaleString('fr-FR', {
      day: '2-digit', month: '2-digit', year: 'numeric',
      hour: '2-digit', minute: '2-digit'
    });
  };
  const dateDeSource = (source) => {
    const entete = (String(source).match(/\/\/\s*==UserScript==([\s\S]*?)\/\/\s*==\/UserScript==/) || [])[1] || '';
    const m = entete.match(/^\s*\/\/\s*@(?:date|updated|versionDate)\s+(.+)/mi);
    return m ? m[1].trim() : '';
  };
  const versionDe = (source) => {
    const entete = (String(source).match(/\/\/\s*==UserScript==([\s\S]*?)\/\/\s*==\/UserScript==/) || [])[1] || '';
    const m = entete.match(/^\s*\/\/\s*@version\s+(\S+)/m);
    return m ? m[1] : null;
  };
  const lireCacheLoader = () => {
    try { const c = JSON.parse(localStorage.getItem(CLE_CACHE_LOADER)); return c && typeof c.source === 'string' ? c : null; }
    catch (e) { return null; }
  };
  const infoVersionChargee = () => {
    const c = lireCacheLoader();
    if (c) {
      const v = versionDe(c.source) || VERSION;
      const dSource = dateDeSource(c.source);
      const d = dSource || (c.date ? formaterDateFr(c.date) : (DATE_VERSION ? formaterDateFr(DATE_VERSION) : ''));
      return { version: v, date: d };
    }
    return { version: VERSION, date: DATE_VERSION ? formaterDateFr(DATE_VERSION) : '' };
  };
  const versionChargee = () => infoVersionChargee().version;
  async function telechargerInfoDistante() {
    const antiCache = '_cb=' + Date.now() + '_' + Math.random().toString(36).slice(2, 8);
    let dateCommit = '';
    try {
      const apiRes = await fetch(URL_API_COMMITS + '?' + antiCache, { cache: 'no-store' });
      if (apiRes.ok) {
        const apiJson = await apiRes.json();
        const isoDate = apiJson?.commit?.committer?.date || apiJson?.commit?.author?.date || '';
        if (isoDate) dateCommit = formaterDateFr(isoDate);
        if (apiJson && apiJson.sha) {
          const rawShaUrl = 'https://raw.githubusercontent.com/Chutjetedis/Darkfourmis/' + apiJson.sha + '/boite-outils.js?' + antiCache;
          const rSha = await fetch(rawShaUrl, { cache: 'no-store' });
          if (rSha.ok) {
            const source = await rSha.text();
            const v = versionDe(source);
            if (!v) throw new Error('version introuvable dans le fichier');
            return { version: v, date: dateDeSource(source) || dateCommit, source };
          }
        }
      }
    } catch (_) {}
    const sep = URL_SCRIPT.includes('?') ? '&' : '?';
    const r = await fetch(URL_SCRIPT + sep + antiCache, { cache: 'no-store' });
    if (!r.ok) throw new Error('HTTP ' + r.status);
    const source = await r.text();
    const v = versionDe(source);
    if (!v) throw new Error('version introuvable dans le fichier');
    return { version: v, date: dateDeSource(source) || dateCommit, source };
  }

  function couleurIconeMenu() {
    const refSpan = document.querySelector('#menu_horizontal a:not(#boutonBoiteOutils) span');
    if (!refSpan) return '#e9dcc0';
    const cs = getComputedStyle(refSpan);
    if (cs.color && cs.color !== 'rgba(0, 0, 0, 0)' && cs.color !== 'transparent') return cs.color;
    const refA = refSpan.closest('a');
    if (refA) {
      const ca = getComputedStyle(refA).color;
      if (ca && ca !== 'rgba(0, 0, 0, 0)' && ca !== 'transparent') return ca;
    }
    return '#e9dcc0';
  }
  function construireIconeDataUrl(coul) {
    const svg = "<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'>" +
      "<path d='M22 20v-6a4 4 0 0 1 4-4h12a4 4 0 0 1 4 4v6' fill='none' stroke='" + coul + "' stroke-width='5' stroke-linejoin='round'/>" +
      "<rect x='6' y='20' width='52' height='34' rx='6' fill='" + coul + "'/><rect x='6' y='34' width='52' height='4' fill='rgba(0,0,0,.35)'/>" +
      "<rect x='27' y='31' width='10' height='10' rx='2' fill='rgba(0,0,0,.35)'/></svg>";
    return 'data:image/svg+xml,' + encodeURIComponent(svg);
  }

  function ajouterBouton() {
    const ul = document.getElementById('menu_horizontal');
    if (!ul) return;

    const coul = couleurIconeMenu();
    const iconeUrl = construireIconeDataUrl(coul);
    const aideLi = document.getElementById('boutonAide')?.closest('li') || ul.lastElementChild;
    let li = document.getElementById('boutonBoiteOutils')?.closest('li');
    if (!li) {
      li = document.createElement('li');
      const a = document.createElement('a');
      a.id = 'boutonBoiteOutils';
      a.href = '#';
      const span = document.createElement('span');
      span.style.cssText = 'background:url("' + iconeUrl + '") center / contain no-repeat !important;';
      a.append(span, document.createTextNode('Outils'));
      a.addEventListener('click', (e) => { e.preventDefault(); e.stopPropagation(); basculer(); });
      li.appendChild(a);
    } else {
      const span = li.querySelector('a > span');
      if (span && span.dataset.coul !== coul) {
        span.dataset.coul = coul;
        span.style.setProperty('background-image', 'url("' + iconeUrl + '")', 'important');
      }
    }

    if (aideLi && aideLi.parentElement === ul) {
      if (aideLi.nextElementSibling !== li) {
        ul.insertBefore(li, aideLi.nextElementSibling);
      }
    } else if (!li.parentElement) {
      ul.appendChild(li);
    }

    const lis = [...ul.children].filter((el) => el.tagName === 'LI');
    const ulW = ul.getBoundingClientRect().width;
    const sumW = lis.reduce((acc, el) => acc + el.getBoundingClientRect().width, 0);
    if (ulW > 0 && sumW > ulW + 2) {
      const premier = lis[0];
      const autres = lis.slice(1);
      const wPremier = premier ? premier.getBoundingClientRect().width : 0;
      const pctPremier = premier && wPremier > 0 && wPremier < ulW * 0.15 ? (wPremier / ulW) * 100 : (100 / lis.length);
      const pctAutre = (100 - pctPremier) / autres.length;
      if (premier) premier.style.setProperty('width', pctPremier.toFixed(3) + '%', 'important');
      autres.forEach((el) => el.style.setProperty('width', pctAutre.toFixed(3) + '%', 'important'));
    }
  }

  const CSS = `
    ${fzCssFenetres({ shadow: true })}
    .panneau {
      top: 2vh; max-width: 620px; height: auto;
      max-height: 94vh; max-height: 94dvh;
      font: 15px Arial, sans-serif;
    }
    .corps { padding: 8px; }
    .bloc {
      padding: 6px 10px; margin: 0 0 6px; border-radius: 10px;
      background: #d3ac65; border-left: 4px solid #69a849;
      font-size: 13px; line-height: 1.4;
    }
    .bloc .actions { margin: 4px 0 0; }
    .bloc .bouton { padding: 4px 10px; min-height: 28px; font-size: 12px; }
    .groupe { grid-column: 1 / -1; margin: 6px 0 0; font-size: 14px; border-bottom: 1px solid #88602c; }
    #liste { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: 5px; }
    .module.ouvert { grid-column: 1 / -1; }
    .module {
      display: flex; align-items: center; gap: 6px; padding: 8px; margin: 0; border-radius: 10px;
      background: linear-gradient(150deg, #f3dba3, #d3ac65); border: 1px solid #b89a5e;
      box-shadow: inset 0 1px 2px #ffffff90; min-width: 0;
    }
    .module.ouvert { background: #fff4d9; border: 2px solid #38240e; }
    .module.ouvert small { display: block; margin-top: 3px; font-size: 13px; color: #38240e; }
    .module.ouvert .info { color: #fff4d9; background: #38240e; border-radius: 6px; }
    .icone { flex: none; width: 24px; text-align: center; font-size: 19px; line-height: 1; }
    .icone svg { display: block; width: 24px; height: 24px; }
    .texte { flex: 1; min-width: 0; font-size: 15px; line-height: 1.25; overflow-wrap: anywhere; }
    .texte b { display: block; }
    .texte small { display: none; color: #725d34; line-height: 1.25; }
    .info { flex: none; padding: 2px 4px; border: 0; background: none; color: #725d34; font-size: 19px; line-height: 1; cursor: pointer; }
    .interrupteur {
      -webkit-appearance: none; appearance: none; position: relative; flex: none; width: 36px; height: 20px; margin: 0;
      border-radius: 13px; border: 1px solid #88602c; cursor: pointer;
      background: linear-gradient(180deg, #e5d0a6, #c9b083, #ad9366);
    }
    .interrupteur::after {
      content: ""; position: absolute; top: 2px; left: 2px; width: 14px; height: 14px; border-radius: 50%;
      background: #fff4d9; border: 1px solid #88602c; transition: left .15s;
    }
    .interrupteur:checked { background: linear-gradient(180deg, #a5d17c, #69a849 48%, #488333); }
    .interrupteur:checked::after { left: 18px; }
    .actions { display: flex; flex-wrap: wrap; justify-content: center; gap: 8px; margin: 6px 0 2px; }
    .bouton {
      background: var(--fz-gradient-bouton); color: var(--fz-texte); border: 1px solid var(--fz-bordure);
      border-radius: var(--fz-rayon-bouton); padding: 7px 12px; min-height: 32px;
      font: 600 var(--fz-taille-13) var(--fz-police); cursor: pointer;
      box-shadow: var(--fz-ombre-relief); text-shadow: var(--fz-ombre-texte);
      transition: box-shadow 0.15s, transform 0.15s, background 0.15s;
    }
    .bouton:hover { background: var(--fz-gradient-survol); }
    .bouton:active { box-shadow: var(--fz-ombre-creuse); transform: translateY(1px); }
    .bouton[disabled] { opacity: .6; cursor: default; }
    .actions .bouton { padding: 6px 12px; font-size: 13px; }
    .statut, .note { color: #725d34; font-size: 13px; }
    .statut:empty { display: none; }
    .note { margin: 6px 0; }
    .alerte { color: #a32d46; }
    @media (max-width: 650px) {
      .panneau {
        top: 6px;
        width: calc(100vw - 12px);
        max-width: calc(100vw - 12px);
        max-height: calc(100vh - 12px);
        max-height: calc(100dvh - 12px);
      }
      .corps { padding: 5px; }
      .bloc { padding: 3px 8px; margin-bottom: 3px; font-size: 11px; }
      .bloc .actions { margin-top: 2px; }
      .bloc .bouton { min-height: 24px; padding: 2px 8px; }
      #liste { gap: 3px; }
      .groupe { margin-top: 2px; font-size: 12px; }
      .module { padding: 4px 5px; gap: 3px; }
      .icone { width: 18px; font-size: 15px; }
      .icone svg { width: 18px; height: 18px; }
      .texte { font-size: 12px; line-height: 1.15; overflow-wrap: break-word; hyphens: auto; }
      .info { padding: 0; font-size: 14px; }
      .interrupteur { width: 30px; height: 18px; }
      .interrupteur::after { width: 12px; height: 12px; }
      .interrupteur:checked::after { left: 14px; }
      .note { margin: 3px 0; font-size: 11px; }
      .credit { display: none; }
    }
  `;
  const HTML = `
    <div class="fz-fond fond" id="fond"></div>
    <section class="fz-panneau panneau">
      <div class="fz-entete entete"><small class="credit" style="position:absolute;left:10px;max-width:70px;font-size:10px;line-height:1.2;font-style:italic;color:#725d34">by Darkfourmis</small><strong class="fz-titre titre">Boîte à outils</strong><button type="button" class="fz-bouton bouton fz-fermer fermer" id="fermer">Fermer</button></div>
      <div class="fz-corps corps">
        <div class="bloc">
          <div>Version <b id="vc"></b> <small class="statut" id="dc"></small> · GitHub <b id="vd">?</b> <small class="statut" id="dd"></small></div>
          <div class="statut" id="statut"></div>
          <div class="actions">
            <button type="button" class="bouton" id="verifier">Vérifier</button>
            <button type="button" class="bouton" id="forcer">Mettre à jour</button>
          </div>
        </div>
        <div class="actions"><button type="button" class="bouton" id="tout"></button></div>
        <div id="liste"></div>
        <p class="note" id="note">Coche ou décoche un outil : le changement s'applique après rechargement de la page.</p>
        <div class="actions"><button type="button" class="bouton" id="aideBtn">❓ Aide</button><button type="button" class="bouton" id="recharger">Recharger la page</button></div>
      </div>
    </section>`;

  let hote = null, racine = null;
  const $ = (id) => racine.getElementById(id);

  function statut(texte, erreur) {
    const s = $('statut');
    s.textContent = texte || '';
    s.className = 'statut' + (erreur ? ' alerte' : '');
  }

  // Tous les modules sauf la rubrique « Développement »
  const cochesGenerales = () => [...racine.querySelectorAll('#liste .interrupteur')]
    .filter((c) => !['INSPECTEUR', 'SCANNER'].includes(c.dataset.nom));
  const toutActif = () => cochesGenerales().every((c) => c.checked);
  function majTout() { $('tout').textContent = toutActif() ? 'Tout désactiver' : 'Tout activer'; }

  function construire() {
    hote = document.createElement('div');
    document.body.appendChild(hote);
    racine = hote.attachShadow({ mode: 'open' });
    racine.innerHTML = '<style>' + CSS + '</style>' + HTML;

    const liste = $('liste');
    const desactives = lireDesactives();
    const GROUPES = [
      ['Analyse et extraction', ['ANALYSEUR-CHASSE', 'ANALYSE-RC', 'EXPORT-TDC', 'EXPORT-ARMEE']],
      ['Ressources et ponte', ['PREVISIONS', 'PONTE', 'TABLEAU-BORD']],
      ['Espionnage', ['TRACEUR', 'PROFILER']],
      ['Combat', ['ARRIVEES', 'REPLACER-ARMEE', 'CHASSEURS', 'LANCEUR-CHASSES', 'SIMULATEUR']],
      ['Alliance et affichage', ['CHAINE-TDC', 'CONVOIS', 'SUJETS-MEMBRES', 'BARRE-OUTILS', 'REPLIER-COLONIES', 'AJUSTER-TABLEAU-MEMBRES']],
      ['Développement', ['INSPECTEUR', 'SCANNER']]
    ];
    const ranges = GROUPES.flatMap(([, noms]) => noms);
    const autres = MODULES.filter((m) => !ranges.includes(m.nom)).map((m) => m.nom);
    if (autres.length) GROUPES.push(['Autres', autres]);
    const ordonnes = GROUPES.flatMap(([titre, noms]) =>
      noms.map((n) => MODULES.find((m) => m.nom === n)).filter(Boolean)
        .map((m, i) => ({ ...m, groupe: i === 0 ? titre : '' })));
    for (const m of ordonnes) {
      if (m.groupe) {
        const titreGroupe = document.createElement('h3');
        titreGroupe.className = 'groupe';
        titreGroupe.textContent = m.groupe;
        liste.appendChild(titreGroupe);
      }
      const ligne = document.createElement('label');
      ligne.className = 'module';
      ligne.title = m.aide;
      const icone = document.createElement('span');
      icone.className = 'icone';
      if (/^<svg/.test(m.icone)) icone.innerHTML = m.icone; else icone.textContent = m.icone;
      const texte = document.createElement('span');
      texte.className = 'texte';
      const nom = document.createElement('b');
      nom.textContent = m.titre;
      const aide = document.createElement('small');
      aide.textContent = m.aide;
      const ou = document.createElement('small');
      ou.textContent = '📍 ' + m.ou;
      texte.append(nom, aide, ou);
      const coche = document.createElement('input');
      coche.type = 'checkbox';
      coche.className = 'interrupteur';
      coche.dataset.nom = m.nom;
      coche.checked = !desactives[m.nom];
      coche.addEventListener('change', () => {
        const d = lireDesactives();
        d[m.nom] = !coche.checked;
        ecrireDesactives(d);
        majTout();
        const note = $('note');
        note.textContent = 'Changement enregistré : recharge la page pour l\u2019appliquer.';
        note.className = 'note alerte';
      });
      // Bouton ⓘ : affiche la description (pas de survol sur téléphone)
      const info = document.createElement('button');
      info.type = 'button';
      info.className = 'info';
      info.textContent = 'ⓘ';
      info.setAttribute('aria-label', 'Description : ' + m.titre);
      info.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        const dejaOuvert = ligne.classList.contains('ouvert');
        $('liste').querySelectorAll('.ouvert').forEach((l) => l.classList.remove('ouvert'));
        if (!dejaOuvert) ligne.classList.add('ouvert');
      });
      ligne.append(icone, texte, info, coche);
      liste.appendChild(ligne);
    }

    majTout();
    $('tout').addEventListener('click', () => {
      const activer = !toutActif();
      const d = lireDesactives();
      for (const c of cochesGenerales()) { c.checked = activer; d[c.dataset.nom] = !activer; }
      ecrireDesactives(d);
      majTout();
      const note = $('note');
      note.textContent = 'Changement enregistré : recharge la page pour l\u2019appliquer.';
      note.className = 'note alerte';
    });
    $('fermer').addEventListener('click', fermer);
    $('fond').addEventListener('click', fermer);
    $('aideBtn').addEventListener('click', ouvrirAide);
    $('recharger').addEventListener('click', () => location.reload());
    $('verifier').addEventListener('click', verifier);
    $('forcer').addEventListener('click', forcer);
  }

  async function verifier() {
    statut('Vérification…');
    try {
      const info = await telechargerInfoDistante();
      $('vd').textContent = info.version;
      $('dd').textContent = info.date ? '(' + info.date + ')' : '';
      statut(info.version === versionChargee() ? 'Tu as la dernière version.' : 'Une version différente est disponible : utilise « Forcer la mise à jour ».');
      return info.version;
    } catch (e) {
      statut('Vérification impossible : ' + e.message, true);
      return null;
    }
  }

  async function forcer() {
    const bouton = $('forcer');
    bouton.disabled = true;
    statut('Téléchargement de la dernière version sur GitHub…');
    let info;
    try {
      info = await telechargerInfoDistante();
      $('vd').textContent = info.version;
      $('dd').textContent = info.date ? '(' + info.date + ')' : '';
    } catch (e) {
      statut('Vérification impossible : ' + e.message, true);
      bouton.disabled = false;
      return;
    }
    const cache = lireCacheLoader();
    if (!cache) {
      statut('Aucun Loader détecté : la mise à jour passe par l\u2019extension Userscripts (version sur GitHub : ' + info.version + ').', true);
      bouton.disabled = false;
      return;
    }
    try {
      cache.source = info.source;
      cache.date = Date.now();
      localStorage.setItem(CLE_CACHE_LOADER, JSON.stringify(cache));
    } catch (e) {
      statut('Impossible d\u2019écrire dans le cache du Loader : ' + e.message, true);
      bouton.disabled = false;
      return;
    }
    statut('Cache mis à jour (version ' + info.version + ') : rechargement…');
    setTimeout(() => location.reload(), 400);
  }

  // Guide intégré, affiché en plein écran par-dessus le jeu.
  function ouvrirAide() {
    fzInjecterThemeFenetres();
    const boite = document.createElement('div');
    boite.style.cssText = 'position:fixed;inset:0;z-index:2147483647;background:radial-gradient(ellipse at top,#ead4a0,transparent 80%),linear-gradient(145deg,#dfc28a,#bc9455);display:flex;flex-direction:column;padding:env(safe-area-inset-top,0px) 0 env(safe-area-inset-bottom,0px)';
    const retour = document.createElement('button');
    retour.type = 'button';
    retour.className = 'fz-bouton';
    retour.textContent = '✕ Fermer l’aide';
    retour.style.cssText = 'flex:none;margin:8px 12px;padding:12px 16px;font:700 16px Arial,sans-serif;background:linear-gradient(180deg,#edaa8b,#d77959 48%,#b9573d);color:#2b0d06;border:1px solid #88602c;border-radius:12px;box-shadow:inset 0 1px 2px #ffffff90,0 3px 6px rgba(0,0,0,.35);cursor:pointer';
    retour.onclick = () => boite.remove();
    const cadre = document.createElement('iframe');
    cadre.style.cssText = 'flex:1;width:100%;border:0';
    cadre.onload = () => {
      const d = cadre.contentDocument;
      d.addEventListener('click', (e) => {
        const lien = e.target.closest('a[href^="#"]');
        if (!lien) return;
        e.preventDefault();
        d.getElementById(lien.getAttribute('href').slice(1))?.scrollIntoView();
      });
    };
    cadre.srcdoc = DOC_AIDE;
    boite.append(cadre, retour); // bouton en bas, à portée du pouce
    document.body.appendChild(boite);
  }
  const DOC_AIDE = "<!doctype html><html><head><meta charset=utf8><meta name=viewport content=\"width=device-width,initial-scale=1,viewport-fit=cover\"><style>:root{color-scheme:light;box-sizing:border-box;padding-top:env(safe-area-inset-top,0px);padding-bottom:env(safe-area-inset-bottom,0px)}html{scroll-padding-top:env(safe-area-inset-top,0px)}body{margin:0;padding:0;font:14px -apple-system,BlinkMacSystemFont,sans-serif;background:#fff;color:#000}img{max-width:100%}[hidden]:not([hidden=until-found i]){display:none!important}</style></head><body>\n\n<title>Boîte à outils Fourmizzz</title>\n<meta name=\"claude:viewport-fit-sides\" content=\"cover\">\n\n\n<style>\n:root{\n  --bg:#efeee5; --surface:#fbfaf3; --fg:#25251c; --muted:#62614d; --line:#d6d4c0;\n  --accent:#4d5a26; --accent-ink:#ffffff; --chip:#e4e3d0;\n  --g-parch:#d5c18b; --g-parch-edge:#8e7a3c; --g-text:#1b1608; --g-olive:#4a4d3b; --g-olive-dk:#34362a;\n  --g-light:#ecead2; --g-red:#b5341c; --g-added:#e8830c; --g-brown:#7a3b00; --g-blue:#3b82f6;\n  --g-danger:#ff6a57; --g-warn:#ffb347; --g-pos:#1e5c12; --g-neg:#9c0f20;\n  --display:\"Space Grotesk\",\"Helvetica Neue\",Arial,sans-serif; --text:\"Inter\",system-ui,-apple-system,\"Segoe UI\",sans-serif; --mono:\"IBM Plex Mono\",ui-monospace,Menlo,Consolas,monospace;\n}\n@media (prefers-color-scheme: dark){:root:not([data-theme=\"light\"]){\n  --bg:#161711; --surface:#20211a; --fg:#ecebdc; --muted:#a9a892; --line:#383a2c; --accent:#b4c76a; --accent-ink:#1a1d0c; --chip:#2c2e22; color-scheme:dark}}\n:root[data-theme=\"dark\"]{\n  --bg:#161711; --surface:#20211a; --fg:#ecebdc; --muted:#a9a892; --line:#383a2c; --accent:#b4c76a; --accent-ink:#1a1d0c; --chip:#2c2e22; color-scheme:dark}\n*{box-sizing:border-box}\nbody{background:var(--bg);color:var(--fg);font:16px/1.6 var(--text);margin:0;\n  padding-left:max(16px,env(safe-area-inset-left,0px));padding-right:max(16px,env(safe-area-inset-right,0px));padding-block:0}\n.wrap{max-width:960px;margin:0 auto}\nheader.top{padding-block:44px 28px;display:grid;gap:16px}\nh1{font:600 clamp(30px,7vw,48px)/1.08 var(--display);margin:0;text-wrap:balance;letter-spacing:-.01em}\n.intro{max-width:62ch;color:var(--muted);margin:0}\n.legend{display:flex;flex-wrap:wrap;align-items:center;gap:10px;font-size:14px;color:var(--muted)}\n.swatch{width:46px;height:18px;border:2px dashed var(--g-added);border-radius:4px;background:var(--surface)}\nnav.idx{display:flex;flex-wrap:wrap;gap:8px;margin-top:6px}\nnav.idx a{font:500 13px/1 var(--mono);text-decoration:none;color:var(--fg);background:var(--chip);padding:9px 12px;border-radius:6px;letter-spacing:.02em}\nnav.idx a:hover,nav.idx a:focus-visible{outline:2px solid var(--accent);outline-offset:1px}\nsection.mod{border-top:1px solid var(--line);padding-block:40px;display:grid;gap:22px}\n.mod-top{display:grid;gap:10px}\n.mod-label{display:flex;flex-wrap:wrap;align-items:center;gap:10px;font:500 13px/1 var(--mono);color:var(--muted);letter-spacing:.04em;text-transform:uppercase}\n.code{background:var(--accent);color:var(--accent-ink);padding:6px 9px;border-radius:5px;letter-spacing:.06em}\nh2{font:600 clamp(22px,4.6vw,30px)/1.15 var(--display);margin:0;text-wrap:balance}\n.lead{margin:0;max-width:64ch}\n.where{font-size:14px;color:var(--muted);margin:0}\n.where b{color:var(--fg);font-weight:600}\n.shots{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,290px),1fr));gap:22px 20px;align-items:start}\n.shots.one{grid-template-columns:minmax(0,560px)}\nfigure{margin:0;display:grid;gap:9px;min-width:0}\nfigcaption{font-size:14px;color:var(--muted);max-width:52ch}\nfigcaption b{color:var(--fg);font-weight:600}\n.notes{margin:0;padding:0;list-style:none;display:grid;gap:8px;max-width:66ch}\n.notes li{padding-left:18px;position:relative;font-size:15px}\n.notes li::before{content:\"\";position:absolute;left:2px;top:.68em;width:7px;height:7px;border-radius:50%;background:var(--accent)}\ncode,.mono{font-family:var(--mono);font-size:.88em}\ncode{background:var(--chip);padding:2px 5px;border-radius:4px}\n.tablewrap{overflow-x:auto;max-width:100%}\ntable.ref{border-collapse:collapse;width:100%;font-size:14px;min-width:300px}\ntable.ref th,table.ref td{text-align:left;padding:8px 10px;border-bottom:1px solid var(--line);vertical-align:top}\ntable.ref th{font:600 12px/1 var(--mono);letter-spacing:.06em;text-transform:uppercase;color:var(--muted)}\n\n/* ---- maquettes : couleurs du jeu, identiques en clair et en sombre ---- */\n.game{background:var(--g-parch);color:var(--g-text);font:14px/1.45 Arial,Helvetica,sans-serif;padding:14px;border:1px solid var(--g-parch-edge);border-radius:8px;min-width:0}\n.game h3{font:700 italic 17px/1.2 Arial,sans-serif;color:var(--g-red);margin:0 0 6px}\n.game p{margin:0 0 8px}\n.added{outline:2px dashed var(--g-added);outline-offset:2px;border-radius:3px}\n.ex{font:500 11px/1 var(--mono);letter-spacing:.05em;text-transform:uppercase;color:var(--muted)}\nsvg.ic{width:1.2em;height:1.2em;vertical-align:-.2em;flex:none}\n.hdr{background:var(--g-olive);color:var(--g-light);border-radius:8px;width:100%;max-width:290px;padding:0 0 12px;font:14px/1.3 Arial,sans-serif;box-shadow:0 2px 6px #0004;overflow:hidden}\n.hdr-t{background:var(--g-olive-dk);text-align:center;padding:7px 8px;font-size:17px;letter-spacing:.02em;margin-bottom:8px}\n.hdr-r{display:flex;align-items:center;gap:8px;padding:2px 14px}\n.hdr-r svg{width:26px;height:26px}\n.bar{height:6px;background:#2f3126;margin:2px 14px 4px;border-radius:2px}\n.bar i{display:block;height:100%;background:#c9473a;border-radius:2px}\n.bar.mat i{background:#b5651d}\n.hdr-b{margin:3px 14px 5px;font-size:12px;display:inline-block;padding:1px 3px;color:var(--g-light)}\n.hdr-b.danger{color:var(--g-danger);font-weight:700}\n.hdr-b.warning{color:var(--g-warn);font-weight:700}\n.amel{display:grid;gap:8px}\n.amel h4{margin:0 0 4px;font:700 15px/1.2 Arial,sans-serif}\n.amel .soon{color:var(--g-brown);font-weight:700;font-size:.9em;margin:6px 0 0;display:inline-block;padding:2px 3px}\n.cost{display:flex;flex-wrap:wrap;gap:12px;font-size:13px}\n.cost span{display:inline-flex;align-items:center;gap:5px}\n.fields{background:#d9c78f;border:2px solid #b19a4b;padding:10px;display:grid;gap:8px;max-width:330px}\n.fields label{display:flex;align-items:center;gap:6px;font-size:13px}\n.fields .val{margin-left:auto;background:#fff;border-radius:6px;padding:3px 8px;min-width:104px;font-size:12px;text-align:left}\n.btn{display:inline-block;background:var(--g-blue);color:#fff;border-radius:999px;padding:4px 14px;font-size:13px;border:1px solid #fff9}\n.chatline{display:grid;gap:10px;font-size:14px}\n.tb{display:flex;flex-wrap:wrap;align-items:center;gap:3px;margin-bottom:6px}\n.tb .sw{width:24px;height:22px;border-radius:3px;border:1px solid #0003;background:#cc0000}\n.tb .tbtn{min-width:26px;height:26px;display:inline-flex;align-items:center;justify-content:center;border-radius:4px;color:#30200d;font:700 14px Arial,sans-serif;padding:0 3px}\n.tb .tbtn svg{width:16px;height:16px}\n.tb .tbtn:nth-child(n){background:#0000000d}\n.tb label{font:12px Arial,sans-serif;color:#30200d;margin:0 4px;display:inline-flex;align-items:center;gap:3px}\n.ta{background:#fffbe9;border:1px solid var(--g-parch-edge);border-radius:4px;padding:8px;min-height:54px;font-size:14px}\n.out{font:12px/1.5 var(--mono);background:#0000001a;border-radius:4px;padding:7px 9px;word-break:break-all;color:var(--g-text)}\n.gold{display:inline-block;background:linear-gradient(180deg,#f5d99b,#c99b4e);color:#38240e;border:1px solid #88602c;border-radius:8px;padding:3px 10px;font:600 12px Arial,sans-serif}\n.msgrow{display:flex;flex-wrap:wrap;align-items:center;gap:8px;font-size:14px}\n.panel{background:radial-gradient(ellipse at top,#ead4a0,transparent 80%),linear-gradient(145deg,#dfc28a,#bc9455);border:2px solid #88602c;border-radius:14px;padding:10px;color:#38240e;font:13px/1.4 Arial,sans-serif;min-width:0}\n.panel .pt{background:linear-gradient(180deg,#f4d58b,#d6a54b 48%,#b78330);border:1px solid #88602c;border-radius:30px;padding:6px 14px;text-align:center;font-weight:700;text-transform:uppercase;font-size:13px;margin-bottom:8px}\n.panel .bloc{background:#d3ac65;border-left:4px solid #69a849;border-radius:8px;padding:7px 9px;margin:6px 0}\n.cards{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px;margin:8px 0}\n.cards div{background:linear-gradient(150deg,#f3dba3,#d3ac65);border:1px solid #b89a5e;border-radius:8px;padding:6px 3px;text-align:center;display:grid;gap:2px;font-size:11px}\n.cards b{font-size:13px;overflow-wrap:anywhere}\n.panel table{width:100%;border-collapse:collapse;font-size:12px}\n.panel th,.panel td{border-bottom:1px solid #88602c;padding:4px 5px;text-align:right}\n.panel th:first-child,.panel td:first-child{text-align:left}\n.pos,.neg{display:inline-block;padding:1px 6px;border-radius:6px;background:#fff4d9;font-weight:700}\n.pos{color:var(--g-pos)}.neg{color:var(--g-neg)}\n.forumbar{display:flex;align-items:center;justify-content:flex-end;gap:5px;color:#30200d}\n.forumbar span{border:1px solid #30200d;padding:3px;display:inline-flex;min-width:26px;height:26px;align-items:center;justify-content:center;font-weight:700}\n.forumbar svg{width:18px;height:18px}\n.dlg{background:#f4f4f4;color:#111;border-radius:12px;padding:14px;font:13px/1.45 system-ui,sans-serif;box-shadow:0 6px 20px #0005;max-width:360px}\n.dlg .ok{display:flex;justify-content:flex-end;gap:8px;margin-top:10px}\n.dlg .ok span{padding:4px 12px;border-radius:6px;background:#e1e1e1}\n.dlg .ok span.pri{background:var(--g-blue);color:#fff}\n.num{display:inline-block;background:#fff;color:#111;border-radius:6px;padding:2px 8px;min-width:64px;text-align:right;font-size:12px}\n.ctl{display:flex;flex-wrap:wrap;align-items:center;justify-content:flex-end;gap:6px 8px;margin-bottom:10px;font-size:15px}\n.army{width:100%;border-collapse:collapse;font-size:13px;text-align:center}\n.army th{background:#c4ae6c;padding:5px 4px;font-weight:700}\n.army td{padding:4px}\n.army td:first-child{text-align:left;padding-left:8px;font-weight:700}\n.army tr.on td{background:#c9b574}\n.army td b{font-variant-numeric:tabular-nums}\n.stack{display:grid;gap:14px;min-width:0}\n.steps{display:grid;gap:14px;counter-reset:s;margin:0;padding:0;list-style:none;max-width:66ch}\n.steps li{counter-increment:s;padding-left:42px;position:relative}\n.steps li::before{content:counter(s);position:absolute;left:0;top:-2px;width:30px;height:30px;border-radius:50%;background:var(--accent);color:var(--accent-ink);font:600 15px/30px var(--display);text-align:center}\n.names{display:flex;flex-wrap:wrap;gap:8px}\n.names .code{font:500 13px/1 var(--mono)}\nfooter{border-top:1px solid var(--line);padding-block:28px 48px;color:var(--muted);font-size:14px}\n@media (prefers-reduced-motion:no-preference){nav.idx a{transition:background .15s}}\n</style>\n<svg width=\"0\" height=\"0\" style=\"position:absolute\" aria-hidden=\"true\"><defs>\n<symbol id=\"i-apple\" viewBox=\"0 0 24 24\"><circle cx=\"12\" cy=\"14\" r=\"8\" fill=\"#d8261c\"/><path d=\"M12 6c0-3 2-4 4-4 0 3-2 4-4 4z\" fill=\"#3c8a2e\"/></symbol>\n<symbol id=\"i-log\" viewBox=\"0 0 24 24\"><rect x=\"2\" y=\"8\" width=\"20\" height=\"9\" rx=\"4\" fill=\"#8a5a2b\"/><ellipse cx=\"20\" cy=\"12.5\" rx=\"2.5\" ry=\"4.5\" fill=\"#d9b27a\"/></symbol>\n<symbol id=\"i-ant\" viewBox=\"0 0 24 24\"><ellipse cx=\"6\" cy=\"14\" rx=\"4\" ry=\"3\" fill=\"#111\"/><ellipse cx=\"13\" cy=\"13\" rx=\"2.5\" ry=\"2\" fill=\"#111\"/><ellipse cx=\"18.5\" cy=\"11\" rx=\"3\" ry=\"2.5\" fill=\"#111\"/><path d=\"M5 17l-2 4M9 17l-1 5M14 15l1 6M18 14l3 5M20 9l2-4\" stroke=\"#111\" stroke-width=\"1.2\" fill=\"none\"/></symbol>\n<symbol id=\"i-swords\" viewBox=\"0 0 32 32\">\n<g stroke-linecap=\"round\"><line x1=\"5\" y1=\"5\" x2=\"17\" y2=\"17\" stroke=\"#000\" stroke-width=\"7.5\"/><line x1=\"15.5\" y1=\"22.5\" x2=\"22.5\" y2=\"15.5\" stroke=\"#000\" stroke-width=\"4.6\"/><line x1=\"20\" y1=\"20\" x2=\"25\" y2=\"25\" stroke=\"#000\" stroke-width=\"5\"/><circle cx=\"26.5\" cy=\"26.5\" r=\"3.6\" fill=\"#000\"/>\n<line x1=\"27\" y1=\"5\" x2=\"15\" y2=\"17\" stroke=\"#000\" stroke-width=\"7.5\"/><line x1=\"16.5\" y1=\"22.5\" x2=\"9.5\" y2=\"15.5\" stroke=\"#000\" stroke-width=\"4.6\"/><line x1=\"12\" y1=\"20\" x2=\"7\" y2=\"25\" stroke=\"#000\" stroke-width=\"5\"/><circle cx=\"5.5\" cy=\"26.5\" r=\"3.6\" fill=\"#000\"/>\n<line x1=\"5\" y1=\"5\" x2=\"17\" y2=\"17\" stroke=\"#e8262f\" stroke-width=\"4.5\"/><line x1=\"15.5\" y1=\"22.5\" x2=\"22.5\" y2=\"15.5\" stroke=\"#f0c64b\" stroke-width=\"2.2\"/><line x1=\"20\" y1=\"20\" x2=\"25\" y2=\"25\" stroke=\"#4a4a4a\" stroke-width=\"2.6\"/><circle cx=\"26.5\" cy=\"26.5\" r=\"2.2\" fill=\"#f0c64b\"/>\n<line x1=\"27\" y1=\"5\" x2=\"15\" y2=\"17\" stroke=\"#5594fa\" stroke-width=\"4.5\"/><line x1=\"16.5\" y1=\"22.5\" x2=\"9.5\" y2=\"15.5\" stroke=\"#f0c64b\" stroke-width=\"2.2\"/><line x1=\"12\" y1=\"20\" x2=\"7\" y2=\"25\" stroke=\"#4a4a4a\" stroke-width=\"2.6\"/><circle cx=\"5.5\" cy=\"26.5\" r=\"2.2\" fill=\"#f0c64b\"/></g></symbol>\n<symbol id=\"i-img\" viewBox=\"0 0 24 24\"><rect x=\"3\" y=\"5\" width=\"18\" height=\"14\" rx=\"2\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\"/><path d=\"M5 17l5-6 4 4 3-3 3 5z\" fill=\"currentColor\"/></symbol>\n<symbol id=\"i-link\" viewBox=\"0 0 24 24\"><path d=\"M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\"/></symbol>\n<symbol id=\"i-person\" viewBox=\"0 0 24 24\"><circle cx=\"12\" cy=\"8\" r=\"4\" fill=\"currentColor\"/><path d=\"M4 21c0-5 4-7 8-7s8 2 8 7z\" fill=\"currentColor\"/></symbol>\n<symbol id=\"i-group\" viewBox=\"0 0 24 24\"><circle cx=\"6\" cy=\"9\" r=\"3\" fill=\"currentColor\"/><circle cx=\"12\" cy=\"7\" r=\"3.2\" fill=\"currentColor\"/><circle cx=\"18\" cy=\"9\" r=\"3\" fill=\"currentColor\"/><path d=\"M1 20c0-4 3-5.5 5-5.5s4 1.5 4 5.5zM9 20c0-4 2-6 3-6s5 2 5 6zM14 20c0-4 2-5.5 4-5.5s5 1.5 5 5.5z\" fill=\"currentColor\"/></symbol>\n<symbol id=\"i-bubble\" viewBox=\"0 0 24 24\"><path d=\"M4 5h16v11H11l-5 4v-4H4z\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\"/></symbol>\n<symbol id=\"i-wrench\" viewBox=\"0 0 24 24\"><path d=\"M14 3a5 5 0 0 0-4 7L3 17l4 4 7-7a5 5 0 0 0 7-4l-3 3-3-1-1-3z\" fill=\"currentColor\"/></symbol>\n</defs></svg>\n<div class=\"wrap\">\n<header class=\"top\">\n  <h1>Boîte à outils Fourmizzz</h1>\n  <p class=\"intro\">Un seul script (version 1.18.1), seize modules à activer selon tes besoins. Cette page montre, module par module, ce qui apparaît dans le jeu une fois le script installé. Les maquettes utilisent des chiffres d'exemple.</p>\n  <div class=\"legend\"><span class=\"swatch\" aria-hidden=\"true\"></span><span>Les pointillés orange marquent ce que le script ajoute à l'écran.</span></div>\n  <nav class=\"idx\" aria-label=\"Modules\"><b style=\"flex-basis:100%;margin-top:6px\">Ressources et ponte</b><a href=\"#previsions\">Prévisions</a><a href=\"#ponte\">Pontes</a><a href=\"#tableau-bord\">Tableau de bord + horloge</a><b style=\"flex-basis:100%;margin-top:6px\">Espionnage</b><a href=\"#traceur\">Traceur</a><a href=\"#profiler\">Profiler</a><b style=\"flex-basis:100%;margin-top:6px\">Analyse et extraction</b><a href=\"#analyseur-chasse\">Analyseur de chasse</a><a href=\"#analyse-rc\">Analyse RC et bilan TdC</a><a href=\"#export-tdc\">Export des chasses</a><a href=\"#export\">Exporter armée</a><b style=\"flex-basis:100%;margin-top:6px\">Combat</b><a href=\"#arrivees\">Arrivées</a><a href=\"#replacer-armee\">Replacer l’armée</a><a href=\"#chasseurs\">Chasseurs</a><a href=\"#lanceur-chasses\">Lanceur de chasses</a><a href=\"#simulateur\">Simulateur</a><b style=\"flex-basis:100%;margin-top:6px\">Alliance et affichage</b><a href=\"#convois\">Tour convois</a><a href=\"#chaine-tdc\">Création chaîne TdC</a><a href=\"#sujets-membres\">Préparation de guerre</a><a href=\"#barre-outils\">Mise en forme</a><a href=\"#replier-colonies\">Replier les colonies</a><a href=\"#ajuster-tableau-membres\">Ajuster tableau membre</a><b style=\"flex-basis:100%;margin-top:6px\">Développement</b><a href=\"#inspecteur\">Inspecteur de page</a><a href=\"#scanner\">Scanner de style</a><b style=\"flex-basis:100%;margin-top:6px\">Réglages</b><a href=\"#menu\">Menu Outils</a></nav>\n</header>\n\n<h2 style=\"margin:28px 0 8px;border-bottom:2px solid var(--accent)\">Ressources et ponte</h2><section class=\"mod\" id=\"previsions\">\n  <div class=\"mod-top\">\n    <div class=\"mod-label\"><span class=\"code\">PREVISIONS</span></div>\n    <h2>Prévisions de ressources</h2>\n    <p class=\"lead\">Te prévient avant la famine ou le débordement d'un entrepôt, calcule quand tu pourras payer une amélioration, et règle tes ouvrières sur tout le terrain de chasse. Au Laboratoire, un encadré compare aussi la rentabilité d’un niveau d’Armes ou de Bouclier avec la ponte.</p>\n    <p class=\"where\"><b>Où :</b> en-tête sur toutes les pages, puis Construction, Laboratoire et Ressources.</p>\n  </div>\n\n  <div class=\"shots\">\n    <figure><div class=\"hdr\" role=\"img\" aria-label=\"En-tête du jeu : +749 596 549 976 / jour\">\n<div class=\"hdr-t\">S1 darkfourmis</div>\n<div class=\"hdr-r\"><svg class=\"ic\"><use href=\"#i-ant\"/></svg>1 891 215 247</div>\n<div class=\"hdr-r\"><svg class=\"ic\"><use href=\"#i-apple\"/></svg>192 350 545 107 643</div>\n<div class=\"bar\"><i style=\"width:52%\"></i></div>\n<div class=\"hdr-b added \">+749 596 549 976 / jour</div>\n<div class=\"hdr-r\"><svg class=\"ic\"><use href=\"#i-log\"/></svg>101 533 094 459 007</div>\n<div class=\"bar mat\"><i style=\"width:6%\"></i></div>\n</div><figcaption><b>En-tête, situation normale.</b> Le solde de nourriture par jour remplace l'ancien « Solde : … ». Survole-le pour le détail (récolte, champignonnière, armée, chasses de retour).</figcaption></figure>\n    <figure><div class=\"hdr\" role=\"img\" aria-label=\"En-tête du jeu : Famine dans 3 h 20\">\n<div class=\"hdr-t\">S1 darkfourmis</div>\n<div class=\"hdr-r\"><svg class=\"ic\"><use href=\"#i-ant\"/></svg>1 891 215 247</div>\n<div class=\"hdr-r\"><svg class=\"ic\"><use href=\"#i-apple\"/></svg>192 350 545 107 643</div>\n<div class=\"bar\"><i style=\"width:6%\"></i></div>\n<div class=\"hdr-b added danger\">Famine dans 3 h 20</div>\n<div class=\"hdr-r\"><svg class=\"ic\"><use href=\"#i-log\"/></svg>101 533 094 459 007</div>\n<div class=\"bar mat\"><i style=\"width:6%\"></i></div>\n</div><figcaption><b>Famine proche.</b> Rouge sous 6 h, orange sous 24 h. Passe la souris dessus pour voir l'heure exacte.</figcaption></figure>\n    <figure><div class=\"hdr\" role=\"img\" aria-label=\"En-tête du jeu : Entrepôt plein dans 1 j 4 h\">\n<div class=\"hdr-t\">S1 darkfourmis</div>\n<div class=\"hdr-r\"><svg class=\"ic\"><use href=\"#i-ant\"/></svg>1 891 215 247</div>\n<div class=\"hdr-r\"><svg class=\"ic\"><use href=\"#i-apple\"/></svg>192 350 545 107 643</div>\n<div class=\"bar\"><i style=\"width:96%\"></i></div>\n<div class=\"hdr-b added warning\">Entrepôt plein dans 1 j 4 h</div>\n<div class=\"hdr-r\"><svg class=\"ic\"><use href=\"#i-log\"/></svg>101 533 094 459 007</div>\n<div class=\"bar mat\"><i style=\"width:6%\"></i></div>\n</div><figcaption><b>Entrepôt plein.</b> Même alerte sous la jauge de matériaux. Il faut avoir ouvert Construction une fois pour que le script connaisse la capacité.</figcaption></figure>\n  </div>\n\n  <div class=\"shots\">\n    <figure>\n      <div class=\"game\"><div class=\"amel\"><div>\n        <h4>Entrepôt de Nourriture</h4>\n        <p style=\"margin:0\">Capacité actuelle : 250 000 000 000</p>\n        <div class=\"cost\" style=\"margin-top:6px\"><span><svg class=\"ic\"><use href=\"#i-apple\"/></svg>180 000 000 000</span><span><svg class=\"ic\"><use href=\"#i-log\"/></svg>90 000 000 000</span></div>\n        <div class=\"soon added\">⏳ Disponible dans 2 h 15 (aujourd'hui 14 h 05) · manque 1 200 000 matériaux</div>\n      </div></div></div>\n      <figcaption><b>Construction et Laboratoire.</b> Sous chaque amélioration que tu ne peux pas encore payer, le script indique quand ce sera possible.</figcaption>\n    </figure>\n    <figure>\n      <div class=\"tablewrap\"><table class=\"ref\">\n        <tr><th>Message</th><th>Sens</th></tr>\n        <tr><td>⏳ Disponible dans …</td><td>Heure estimée d'après tes récoltes, la champignonnière et l'armée</td></tr>\n        <tr><td>Il manque X ouvrières</td><td>Le coût en ouvrières dépasse ce que tu possèdes</td></tr>\n        <tr><td>Entrepôt trop petit (capacité …)</td><td>Le coût dépasse la capacité de l'entrepôt</td></tr>\n        <tr><td>Jamais au rythme actuel</td><td>Ton solde ne permettra pas de payer</td></tr>\n      </table></div>\n      <figcaption>Les quatre messages possibles.</figcaption>\n    </figure>\n  </div>\n\n  <div class=\"shots\">\n    <figure>\n      <div class=\"game\"><h3>Récoltes</h3>\n        <p><b>51% du terrain est exploité</b> : 171 569 027 ouvrières travaillent sur 333 521 747cm²</p>\n        <div class=\"fields\"><label><svg class=\"ic\"><use href=\"#i-apple\"/></svg>Ouvrières nourriture <span class=\"val\">0</span></label>\n        <label><svg class=\"ic\"><use href=\"#i-log\"/></svg>Ouvrières matériaux <span class=\"val\">171 569 027</span></label><span class=\"btn\" style=\"justify-self:start\">Valider</span></div></div>\n      <figcaption><b>Avant.</b> Une partie du terrain reste inexploitée.</figcaption>\n    </figure>\n    <figure>\n      <div class=\"game\"><h3>Récoltes</h3>\n        <p><b>100% du terrain est exploité</b> : 333 521 747 ouvrières travaillent sur 333 521 747cm²</p>\n        <div class=\"fields\"><label><svg class=\"ic\"><use href=\"#i-apple\"/></svg>Ouvrières nourriture <span class=\"val\">0</span></label>\n        <label><svg class=\"ic\"><use href=\"#i-log\"/></svg>Ouvrières matériaux <span class=\"val added\">333521747</span></label><span class=\"btn\" style=\"justify-self:start\">Valider</span></div></div>\n      <figcaption><b>Après.</b> À l'ouverture de la page Ressources, le champ matériaux se remplit seul (sans espaces) ; il ne reste qu'à cliquer sur « Valider ».</figcaption>\n    </figure>\n  </div>\n\n  <ul class=\"notes\">\n    <li>Le nombre d'ouvrières en matériaux vaut la taille du terrain, moins les ouvrières en nourriture, sans dépasser les ouvrières que tu possèdes.</li>\n    <li>Les alertes de l'en-tête n'apparaissent que si l'événement tombe dans les 30 prochains jours. Sinon, c'est le solde par jour qui s'affiche.</li>\n    <li>Si le jeu affiche déjà une horloge dans le coût d'une amélioration, le script n'écrit que l'heure (« Disponible demain 08 h 30 ») sans le « dans … ».</li>\n    <li>La capacité des entrepôts est lue dans Construction et mise à jour à chaque visite de Construction ou de Laboratoire.</li>\n    <li>Le bandeau « Compte + » est décalé de 22 pixels pour ne plus cacher la ligne du terrain.</li>\n    <li>Réglage en haut du module : <code>DECALAGE_COMPTE_PLUS</code>.</li>\n  </ul>\n</section>\n<section class=\"mod\" id=\"ponte\"><div class=\"mod-top\"><div class=\"mod-label\"><span class=\"code\">PONTE</span></div><h2>Pontes</h2><p class=\"lead\">Te prévient de la fin de tes pontes et t’aide à les calculer.</p><p class=\"where\"><b>Où :</b> sous le bandeau et page de la Reine.</p></div><ul class=\"notes\"><li>Le décompte apparaît à moins de 48 h de la fin, puis « Pontes finies ! Relancer ».</li><li>L’heure de fin est relevée à chaque passage sur la page de la Reine.</li><li>Sur cette page, écris une durée (ex. « 1j 12h ») dans la case du temps : le nombre d’unités se remplit tout seul.</li></ul></section>\n<section class=\"mod\" id=\"tableau-bord\"><div class=\"mod-top\"><div class=\"mod-label\"><span class=\"code\">TABLEAU-BORD</span></div><h2>Tableau de bord + horloge</h2><p class=\"lead\">Affiche ce qui est en cours : ponte, construction, recherche, chasse, attaques et convois, avec le temps restant. Ajoute aussi une horloge HH:MM:SS réglable sous le bandeau.</p><p class=\"where\"><b>Où :</b> tableau de bord dans la boîte « Compte + » ; horloge sous le bandeau, à ras du cadre à droite. L’horloge et le tableau de bord partagent le même interrupteur dans Outils.</p><ul class=\"notes\"><li>L’engrenage de l’horloge permet de régler le décalage en millisecondes par pas de 100 ms, de saisir une valeur précise ou de remettre à zéro.</li><li>Tu peux masquer l’horloge depuis ses réglages ; elle disparaît alors complètement ; l’entrée « Horloge » du menu Fourmilière la fait revenir.</li></ul></div></section>\n<h2 style=\"margin:28px 0 8px;border-bottom:2px solid var(--accent)\">Espionnage</h2><section class=\"mod\" id=\"traceur\"><div class=\"mod-top\"><div class=\"mod-label\"><span class=\"code\">TRACEUR</span></div><h2>Traceur</h2><p class=\"lead\">Suit les joueurs et les alliances à partir des exports officiels du jeu.</p><p class=\"where\"><b>Où :</b> menu Communauté, entrée « Traceur ».</p></div><ul class=\"notes\"><li><b>Mouvements</b> : variations de terrain et de trophées, filtrables par joueur et par alliance.</li><li><b>Vacances / bannis</b> : qui est en vacances ou banni, et les nouveaux bannis.</li><li><b>Alliance</b> : évolution d’une alliance dans le temps.</li><li>L’onglet Profiler est ajouté par le module du même nom.</li></ul></section>\n<section class=\"mod\" id=\"profiler\"><div class=\"mod-top\"><div class=\"mod-label\"><span class=\"code\">PROFILER</span></div><h2>Profiler</h2><p class=\"lead\">Saisis un pseudo puis « Analyser » : le script croise les données du Traceur et de la page ouverte pour dégager les habitudes d’un joueur, et prépare un texte à copier dans un sujet de guerre.</p><p class=\"where\"><b>Où :</b> menu Communauté, « Traceur », onglet Profiler.</p></div><ul class=\"notes\"><li>Les habitudes affichées sont des estimations : plus il y a de données, plus elles sont fiables.</li></ul></section>\n<h2 style=\"margin:28px 0 8px;border-bottom:2px solid var(--accent)\">Analyse et extraction</h2>\n<section class=\"mod\" id=\"analyseur-chasse\">\n  <div class=\"mod-top\">\n    <div class=\"mod-label\"><span class=\"code\">ANALYSEUR-CHASSE</span></div>\n    <h2>Analyseur de chasse</h2>\n    <p class=\"lead\">Transforme tes rapports de chasse en bilan chiffré : pertes, XP, terrain conquis, nourriture, niveaux estimés d'armes et de bouclier.</p>\n    <p class=\"where\"><b>Où :</b> menu Alliance → « Analyse », onglet « Analyse de chasse », ou bouton 👁️ sur les messages « chasseuses ont conquis ». Le script ne fait aucune action de jeu.</p>\n  </div>\n  <div class=\"shots\">\n    <figure>\n      <div class=\"game\"><div class=\"msgrow\"><span>Vos chasseuses ont conquis 4 120 000 cm²</span><span class=\"gold added\">👁️</span></div></div>\n      <figcaption><b>1. Le bouton.</b> Un clic ouvre le message, charge tous les « messages précédents » (une chasse par expédition) puis lance l'analyse.</figcaption>\n    </figure>\n    <figure>\n      <div class=\"panel\" role=\"img\" aria-label=\"Panneau d'analyse de chasse avec chiffres d'exemple\">\n        <div class=\"pt\">Analyse de chasse</div>\n        <div style=\"text-align:center;margin:4px 0\">Niveau TdP (Ponte + Couveuse + Solarium ; 0 = HB) <span class=\"num\">45</span><br><small>Ponte 20 + Couveuse 14 + Solarium 11 = 45</small></div>\n        <div class=\"bloc\"><b>3 chasse(s) analysée(s)</b><br>Niveaux estimés d'après les rapports : Armes <b>24</b>, Bouclier <b>31</b></div>\n        <div class=\"cards\">\n          <div><span>Fourmis envoyées</span><b>1 200 000</b></div><div><span>Fourmis perdues</span><b>38 400</b></div><div><span>Ennemis tués</span><b>2 950 000</b></div>\n          <div><span>Montées d'XP</span><b>61 200</b></div><div><span>Terrain conquis (cm²)</span><b>4 120 000</b></div><div><span>Nourriture</span><b>9 850 000</b></div><div><span>Temps de ponte perdu</span><b>2 j 3 h 12 min</b></div>\n        </div>\n        <table><tr><th>Évolution nette (HB)</th><th>Valeur</th></tr>\n        <tr><td>Vie</td><td><span class=\"neg\">−118 400</span></td></tr><tr><td>Attaque</td><td><span class=\"pos\">+52 300</span></td></tr><tr><td>Défense</td><td><span class=\"neg\">−9 800</span></td></tr></table>\n      </div>\n      <figcaption><b>2. Le panneau.</b> Bilan global, tableau d'évolution nette, tableau par unité (envoyées, perdues, après chasse), puis le détail de chaque chasse en dépliant sa ligne. Boutons : Modifier la saisie, Nouvelle analyse.</figcaption>\n    </figure>\n  </div>\n  <ul class=\"notes\">\n    <li>Le niveau TdP est la somme de la Technique de ponte (Laboratoire), de la Couveuse et du Solarium (Construction). Il est lu tout seul à la première ouverture du panneau ; « Relire mes niveaux » le met à jour, et tu peux aussi le saisir à la main.</li>\n    <li>Le temps de ponte perdu tient compte du TdP. Les niveaux d'armes et de bouclier sont estimés sur la chasse où tes pertes sont les plus lourdes.</li>\n    <li>Si le titre annonce plus d'expéditions que le texte n'en contient, un avertissement signale un bilan partiel.</li>\n    <li>Tu peux aussi coller un ou plusieurs rapports dans la zone de texte du panneau.</li>\n  </ul>\n</section>\n<section class=\"mod\" id=\"analyse-rc\"><div class=\"mod-top\"><div class=\"mod-label\"><span class=\"code\">ANALYSE-RC</span></div><h2>Analyse RC et bilan TdC</h2><p class=\"lead\">Analyse tes rapports de combat (RC) et fait le bilan des terrains de chasse (TdC) pris et perdus.</p><p class=\"where\"><b>Où :</b> menu Alliance → « Analyse ».</p></div><ul class=\"notes\"><li><b>Analyse RC</b> : colle un ou plusieurs rapports complets puis « Analyser le texte collé », ou utilise « Analyser la page » sur le forum et la messagerie.</li><li>Dans la messagerie, ouvre d’abord les conversations à analyser.</li><li><b>Niveaux sous les RC</b> : dans la messagerie, les Armes et le Bouclier estimés (et le Dôme ou la Loge) s’affichent sous chaque rapport ouvert. « ? » = non déterminable.</li><li>« Copier le bilan » prépare le texte à partager ; « ? Aide » explique les sigles et les niveaux estimés.</li><li>L’engrenage règle le niveau maximal recherché (55 par défaut). Une valeur élevée ralentit l’analyse.</li><li><b>Bilan TdC</b> (onglet disponible sur le forum) : terrain pris, perdu et bilan net du sujet ouvert. Décoche un post pour l’exclure.</li><li>Un post qui contient une conversation privée copiée est ignoré.</li></ul></section>\n<section class=\"mod\" id=\"export-tdc\"><div class=\"mod-top\"><div class=\"mod-label\"><span class=\"code\">EXPORT-TDC</span></div><h2>Export des chasses</h2><p class=\"lead\">Envoie les lignes RETOURS POSTES et HISTORIQUE vers ta feuille de calcul.</p><p class=\"where\"><b>Où :</b> sujet du forum d’alliance, bouton « Exporter chasses » à côté de « Répondre ».</p></div><ul class=\"notes\"><li>Au premier clic, saisis l’adresse Apps Script et la clé.</li><li>Maj+clic pour les changer (sur ordinateur).</li></ul></section>\n<section class=\"mod\" id=\"export\"><div class=\"mod-top\"><div class=\"mod-label\"><span class=\"code\">EXPORT-ARMEE</span></div><h2>Exporter armée</h2><p class=\"lead\">Prépare un texte prêt à coller avec ton armée par lieu, tes niveaux d’Armes et de Bouclier et les statistiques.</p><p class=\"where\"><b>Où :</b> page Armée, bouton « Exporter armée ».</p></div><ul class=\"notes\"><li>Clique sur « Copier » dans la fenêtre pour mettre le texte dans le presse-papiers.</li></ul></section>\n<h2 style=\"margin:28px 0 8px;border-bottom:2px solid var(--accent)\">Combat</h2><section class=\"mod\" id=\"arrivees\">\n  <div class=\"mod-top\">\n    <div class=\"mod-label\"><span class=\"code\">ARRIVEES</span></div>\n    <h2>Arrivées et lieu des attaques</h2>\n    <p class=\"lead\">Ajoute à chaque attaque en cours le lieu visé et l'heure exacte d'arrivée, et à chaque chasse son heure de retour.</p>\n    <p class=\"where\"><b>Où :</b> partout où le jeu liste tes attaques et tes chasses en cours.</p>\n  </div>\n  <div class=\"shots\">\n    <figure>\n      <div class=\"game\"><div class=\"chatline\"><span>Vous allez attaquer <b>marneus-calgar</b> (TRAK) dans 53 minutes 38 secondes - <u>Annuler</u>\n      <span class=\"added\" style=\"color:var(--g-brown);font-weight:700;font-size:.9em;padding:1px 3px\"> [Terrain de chasse] · arrive le 26 nov. à 10h53m38s (RC 10h54)</span></span></div></div>\n      <figcaption><b>Attaque.</b> Lieu visé, date d'arrivée à la seconde, et heure du rapport de combat (RC), qui tombe à la minute suivante. Un renfort affiche « arrivent ».</figcaption>\n    </figure>\n    <figure>\n      <div class=\"game\"><div class=\"chatline\"><span>Vos fourmis vont conquérir 4 120 000 cm² dans 3 h 41 min\n      <span class=\"added\" style=\"color:var(--g-brown);font-weight:700;font-size:.9em;padding:1px 3px\"> 13h41m22s · RC 13h42</span></span></div></div>\n      <figcaption><b>Chasse.</b> Heure de retour et heure du rapport.</figcaption>\n    </figure>\n  </div>\n  <ul class=\"notes\">\n    <li>Le lieu est mémorisé au moment où tu envoies l'attaque. Une attaque lancée avant l'installation ou depuis un autre appareil s'affiche sans lieu.</li>\n    <li>Les données sont gardées dans ton navigateur, séparément pour chaque joueur.</li>\n  </ul>\n</section>\n<section class=\"mod\" id=\"replacer-armee\">\n  <div class=\"mod-top\">\n    <div class=\"mod-label\"><span class=\"code\">REPLACER-ARMEE</span></div>\n    <h2>Replacer l'armée</h2>\n    <p class=\"lead\">Un clic pour remettre ton armée en « antisonde » : tout part en Loge, puis quelques unités de ta plus petite unité reviennent au Dôme et au Terrain de chasse.</p>\n    <p class=\"where\"><b>Où :</b> page Armée, juste sous le titre « Troupes en Garnison ». Ce module reprend la fonction « Replacer l'armée » d'Outiiil.</p>\n  </div>\n  <div class=\"shots\">\n    <figure>\n      <div class=\"game\"><h3 style=\"text-align:center;font-style:normal;color:var(--g-text)\">Troupes en Garnison</h3>\n        <div class=\"ctl added\" style=\"padding:4px\">Terrain <span class=\"num\">1</span> Dôme <span class=\"num\">10000000</span> <span class=\"btn\" style=\"background:#e8e8e8;color:#222;border-color:#0003\">Replacer l'armée</span></div>\n        <table class=\"army\"><tr><th></th><th>Terrain</th><th>Dôme</th><th>Loge</th></tr>\n        <tr class=\"on\"><td>JSN</td><td></td><td></td><td><b>20 000 000</b></td></tr></table></div>\n      <figcaption><b>Avant.</b> Toute l'armée est en Loge. Les deux champs donnent le nombre d'unités à laisser au Terrain et au Dôme.</figcaption>\n    </figure>\n    <figure>\n      <div class=\"game\"><h3 style=\"text-align:center;font-style:normal;color:var(--g-text)\">Troupes en Garnison</h3>\n        <div class=\"ctl\" style=\"padding:4px\">Terrain <span class=\"num\">1</span> Dôme <span class=\"num\">10000000</span> <span class=\"btn\" style=\"background:#e8e8e8;color:#222;border-color:#0003\">Replacer l'armée</span></div>\n        <table class=\"army\"><tr><th></th><th>Terrain</th><th>Dôme</th><th>Loge</th></tr>\n        <tr class=\"on\"><td>JSN</td><td><b class=\"added\">1</b></td><td><b class=\"added\">9 377 424</b></td><td><b>10 622 575</b></td></tr></table></div>\n      <figcaption><b>Après.</b> La page se recharge toute seule. Le Dôme reçoit un peu moins que demandé (entre 90 % et 100 %), ce qui évite un chiffre toujours identique.</figcaption>\n    </figure>\n  </div>\n  <ul class=\"notes\">\n    <li>Le script choisit lui-même l'unité : la plus petite que tu possèdes (par exemple la JSN).</li>\n    <li>Les deux champs sont mémorisés dans ton navigateur, par appareil. Au départ : 1 au Terrain, 0 au Dôme.</li>\n    <li>Si tu as moins d'unités que Terrain + Dôme, le script met 30 % de ton stock au Dôme et 1 au Terrain.</li>\n    <li>Si l'armée est déjà bien placée, le bouton le dit et n'envoie rien. Si le jeu refuse un déplacement, son message s'affiche à côté des champs et la page ne se recharge pas.</li>\n    <li>Réglages en haut du module : <code>DEFAUT_TERRAIN</code>, <code>DEFAUT_DOME</code> (valeurs de départ des champs) et <code>DEBUG</code> (true pour voir le détail des échanges avec le jeu).</li>\n  </ul>\n</section>\n<section class=\"mod\" id=\"chasseurs\"><div class=\"mod-top\"><div class=\"mod-label\"><span class=\"code\">CHASSEURS</span></div><h2>Chasseurs</h2><p class=\"lead\">Lit le sujet de la chaîne TdC et t’aide à flooder.</p><p class=\"where\"><b>Où :</b> menu Alliance → « Chasseurs », puis pages Armée et Attaquer.</p></div><ul class=\"notes\"><li><b>Page Membres</b> : en rouge les chasseurs rentrés de chasse, en vert ceux à flooder au-dessus de toi, numérotés dans l’ordre. Des icônes signalent qui est à portée.</li><li><b>Multiflood</b> : liste les cibles à portée, calcule les trajets selon ta vitesse d’attaque, puis envoie les attaques l’une après l’autre, avec pause, reprise et récapitulatif. Les rouges sont prioritaires : un vert qui te ferait grossir avant l’arrivée d’un rouge et réduirait le nombre de vagues possibles sur lui (ou l’annulerait) est décoché automatiquement, avec la raison affichée ; tu peux le recocher, et tes choix manuels ne sont jamais changés.</li><li>Le multiflood lit aussi tes troupes disponibles et tes attaques déjà en route : le nombre de vagues est un budget partagé entre toutes les cibles. Si les troupes ou la limite de vagues ne suffisent pas, un message rouge prévient que toutes les attaques ne seront pas envoyées, avec les cibles concernées.</li><li>Sur téléphone, le tableau des membres masque les colonnes Rang, Technologie et Fourmilière pour tenir dans l’écran.</li><li><b>Page Armée</b> : total des troupes et statistiques.</li><li><b>Page Attaquer</b> : « Lanceur de Flood » (quatre méthodes, antisonde), « Sonder » et « Synchroniser », qui attend le bon moment pour que l’arrivée tombe sur une minute pile.</li><li>Le multiflood, « Flooder », « Sonder » et « Synchroniser » envoient de vraies attaques.</li></ul></section>\n<h2 style=\"margin:28px 0 8px;border-bottom:2px solid var(--accent)\">Alliance et affichage</h2><section class=\"mod\" id=\"lanceur-chasses\"><div class=\"mod-top\"><div class=\"mod-label\"><span class=\"code\">LANCEUR-CHASSES</span></div><h2>Lanceur de chasses</h2><p class=\"lead\">Calcule la répartition de ton armée puis envoie les chasses une à une, après confirmation. Le bouton Arrêter stoppe avant la chasse suivante. Vérifie le tableau avant d’envoyer.</p><p class=\"where\"><b>Où :</b> page Ressources (serveur s1).</p></div></section>\n<section class=\"mod\" id=\"simulateur\"><div class=\"mod-top\"><div class=\"mod-label\"><span class=\"code\">SIMULATEUR</span></div><h2>Simulateur</h2><p class=\"lead\">Onglet Combat : deux armées, Armes, Bouclier et lieu (sans XP). Onglet Chasse : répartition, pertes et réplique estimées. Rien n’est envoyé.</p><p class=\"where\"><b>Où :</b> menu Alliance → Simulateur.</p></div></section>\n<section class=\"mod\" id=\"convois\"><div class=\"mod-top\"><div class=\"mod-label\"><span class=\"code\">CONVOIS</span></div>\n<h2>Tour convois</h2>\n<p class=\"lead\">Tableau des livraisons construit à partir du sujet « T… → joueur » du forum d’alliance : construction, quantités à livrer et reçues, bouton d’envoi pour le joueur dont c’est le tour.</p>\n<p class=\"where\"><b>Où :</b> Fourmilière → Convois.</p>\n<p>Sous le tableau, un encadré placé au-dessus, <b>Convois pour évolutions annexes</b>, lit le sujet « Demande convois… » du forum : qui demande quelle construction, ce qui est déjà reçu, le reste à livrer, une barre d’avancement et le total restant. Les demandes terminées sont repliées. Le script déduit tout du texte des messages (« 71.6/164 », « Pavier reste 100T », « Befree fini »…) : le dernier message pris en compte est affiché sous chaque ligne pour vérifier.</p></div></section>\n<section class=\"mod\" id=\"chaine-tdc\"><div class=\"mod-top\"><div class=\"mod-label\"><span class=\"code\">CHAINE-TDC</span></div><h2>Création chaîne TdC</h2><p class=\"lead\">Met à jour le récapitulatif de la chaîne à partir des messages postés depuis le précédent, puis le publie en réponse au sujet.</p><p class=\"where\"><b>Où :</b> sur le serveur s1, ouvre le sujet de la chaîne : le bouton « Chaîne TdC » apparaît dans le menu Alliance.</p></div><ul class=\"notes\"><li>Le script passe par la page Membres pour lire les terrains de chasse, puis revient sur le sujet.</li><li>Une fenêtre résume les changements (lancements, retours, migrations, doublons, archives). <b>Après « OK », le message est publié</b> ; « Annuler » ne publie rien.</li><li>Le sujet doit contenir un récapitulatif avec les rubriques Chasseurs, Passeurs haut, Passeurs bas et « Floodez les personnes au-dessus de vous ».</li><li>Une chasse passe dans « Retours postés » quand son auteur l’annonce, ou quand sa date est passée et que son terrain dépasse 60 % de la quantité. Les retours de plus de 14 jours vont dans l’historique.</li><li>Une ligne de récapitulatif mal écrite arrête la mise à jour et s’affiche en erreur.</li></ul></section>\n<section class=\"mod\" id=\"sujets-membres\">\n  <div class=\"mod-top\">\n    <div class=\"mod-label\"><span class=\"code\">SUJETS-MEMBRES</span></div>\n    <h2>Préparation de guerre</h2>\n    <p class=\"lead\">Crée d'un coup un sujet de forum par membre de l'alliance, avec un modèle prêt à remplir.</p>\n    <p class=\"where\"><b>Où :</b> dans une section du forum où tu peux créer des sujets, à gauche de la bulle.</p>\n  </div>\n  <div class=\"shots\">\n    <figure>\n      <div class=\"game\"><div class=\"forumbar\"><span class=\"added\" style=\"background:#fff\"><svg style=\"width:20px;height:20px\"><use href=\"#i-swords\"/></svg></span><span><svg><use href=\"#i-bubble\"/></svg></span><span>?</span><span><svg><use href=\"#i-wrench\"/></svg></span></div></div>\n      <figcaption><b>1. Le bouton aux épées croisées.</b> Il demande le tag de l'alliance (proposé d'après le titre de la page), lit sa liste de membres, puis propose :</figcaption>\n    </figure>\n    <figure>\n      <div class=\"dlg\" role=\"img\" aria-label=\"Fenêtre de confirmation avec la liste des sujets à créer\">12 membres trouvés pour \"TRAK\".<br>9 sujets à créer :<br><br>Alpha, Bravo, Charlie, Delta, Echo, Foxtrot, Golf, Hotel, India<br><br>Continuer ?<div class=\"ok\"><span>Annuler</span><span class=\"pri\">OK</span></div></div>\n      <div class=\"dlg\" role=\"img\" aria-label=\"Seconde fenêtre : autoriser la modification du premier message\" style=\"margin-top:12px\">Voulez-vous permettre à tous de modifier le premier message de chaque sujet créé ?<br><br>OK = Oui (coche la case)<br>Annuler = Non (laisse décoché)<div class=\"ok\"><span>Annuler</span><span class=\"pri\">OK</span></div></div>\n      <figcaption><b>2. Confirmations.</b> Une première fenêtre liste les sujets à créer (les membres qui ont déjà un sujet sont ignorés), une seconde demande si tout le monde peut modifier le premier message. Le bouton affiche l'avancement (4/9) pendant la création.</figcaption>\n    </figure>\n    <figure>\n      <div class=\"game\"><p style=\"margin:0 0 6px\"><b>Titre :</b> Alpha (OSD: / OSL: )</p>\n      <div class=\"out\" style=\"white-space:pre-line\">[player]Alpha[/player]\nOSD :\nOSL :\nTDP :\nArmes :\nBouclier :\nVA :\nVC :\nArmée :</div></div>\n      <figcaption><b>3. Le sujet créé.</b> Un titre et un premier message modèles, à compléter ensuite. À la fin, une fenêtre indique le nombre de sujets créés et la page se recharge. En cas d'erreur, la création s'arrête sur le membre concerné.</figcaption>\n    </figure>\n  </div>\n</section>\n<section class=\"mod\" id=\"barre-outils\">\n  <div class=\"mod-top\">\n    <div class=\"mod-label\"><span class=\"code\">BARRE-OUTILS</span></div>\n    <h2>Mise en forme des messages</h2>\n    <p class=\"lead\">Ajoute la barre de mise en forme du Compte+ au chat, aux nouveaux messages et aux réponses de la messagerie.</p>\n    <p class=\"where\"><b>Où :</b> chat d'alliance et général, nouveau message, réponse dans une conversation. La barre ne s'affiche pas si tu as déjà le Compte+ ou Outiiil.</p>\n  </div>\n  <div class=\"shots\">\n    <figure>\n      <div class=\"game\"><div class=\"tb added\" style=\"padding:3px\"><span class=\"sw\" title=\"Couleur\"></span><label><input type=\"checkbox\" checked disabled> auto</label>\n<span class=\"tbtn\"><b>B</b></span><span class=\"tbtn\" style=\"font:italic 700 14px Georgia,serif\">I</span><span class=\"tbtn\" style=\"text-decoration:underline\">U</span>\n<span class=\"tbtn\"><svg><use href=\"#i-img\"/></svg></span><span class=\"tbtn\"><svg><use href=\"#i-link\"/></svg></span>\n<span class=\"tbtn\"><svg><use href=\"#i-person\"/></svg></span><span class=\"tbtn\"><svg><use href=\"#i-group\"/></svg></span>\n<span class=\"tbtn\">&#10077;</span><span class=\"tbtn\">&#8801;</span></div><div class=\"ta\">Rendez-vous ce soir à 21 h pour le TDC</div></div>\n      <figcaption><b>Chat d'alliance.</b> La case « auto » colorie chaque message envoyé avec la couleur choisie. La couleur est mémorisée.</figcaption>\n    </figure>\n    <figure>\n      <div class=\"game\"><div class=\"tb added\" style=\"padding:3px\"><span class=\"sw\" title=\"Couleur\"></span>\n<span class=\"tbtn\"><b>B</b></span><span class=\"tbtn\" style=\"font:italic 700 14px Georgia,serif\">I</span><span class=\"tbtn\" style=\"text-decoration:underline\">U</span>\n<span class=\"tbtn\"><svg><use href=\"#i-img\"/></svg></span><span class=\"tbtn\"><svg><use href=\"#i-link\"/></svg></span>\n<span class=\"tbtn\"><svg><use href=\"#i-person\"/></svg></span><span class=\"tbtn\"><svg><use href=\"#i-group\"/></svg></span>\n<span class=\"tbtn\">&#10077;</span><span class=\"tbtn\">&#8801;</span></div><div class=\"ta\">Bonjour, voici le rapport.</div></div>\n      <figcaption><b>Messagerie.</b> Sans « auto » : choisir une couleur entoure ta sélection (ou place le curseur entre les balises).</figcaption>\n    </figure>\n  </div>\n  <div class=\"tablewrap\"><table class=\"ref\">\n    <tr><th>Bouton</th><th>Insère</th></tr>\n    <tr><td>Gras / Italique / Souligné<br><span class=\"ex\">Ctrl+B / I / U</span></td><td><code>[b]</code> <code>[i]</code> <code>[u]</code></td></tr>\n    <tr><td>Image</td><td><code>[img]adresse[/img]</code></td></tr>\n    <tr><td>Lien</td><td><code>[url=adresse]texte[/url]</code></td></tr>\n    <tr><td>Pseudo / Alliance</td><td><code>[player]…[/player]</code> <code>[ally]…[/ally]</code></td></tr>\n    <tr><td>Citation / Centrer</td><td><code>[quote]…[/quote]</code> <code>[center]…[/center]</code></td></tr>\n    <tr><td>Couleur</td><td><code>[color=#cc0000]…[/color]</code></td></tr>\n  </table></div>\n<div class=\"shots\"><figure><div class=\"game\"><div class=\"forumbar\"><span class=\"gold\">Répondre</span><span class=\"gold added\">⬆ Premier post</span></div></div><figcaption><b>Premier post.</b> Dans un sujet du forum d’alliance, ce bouton à droite de « Répondre » remonte au premier message. Il reste disponible même avec le Compte+ ou Outiiil.</figcaption></figure></div></section>\n<section class=\"mod\" id=\"replier-colonies\"><div class=\"mod-top\"><div class=\"mod-label\"><span class=\"code\">REPLIER-COLONIES</span></div><h2>Replier les colonies</h2><p class=\"lead\">Sur le profil d’un joueur, cache la liste de ses colonies derrière un bouton.</p><p class=\"where\"><b>Où :</b> page Membre (profil), boîte « Informations », ligne « Colonies ».</p></div><ul class=\"notes\"><li>Le bouton « Afficher les N colonies » déplie la liste ; « Masquer les N colonies » la replie.</li><li>Réglage en haut du module : <code>SEUIL_COLONIES</code> (nombre minimal de colonies pour activer le repli).</li></ul></section>\n<h2 style=\"margin:28px 0 8px;border-bottom:2px solid var(--accent)\">Développement</h2><section class=\"mod\" id=\"ajuster-tableau-membres\"><div class=\"mod-top\"><div class=\"mod-label\"><span class=\"code\">AJUSTER-TABLEAU-MEMBRES</span></div><h2>Ajuster tableau membre</h2><p class=\"lead\">Fait tenir le tableau des membres dans la largeur de l’écran du téléphone, sans masquer de colonne.</p><p class=\"where\"><b>Où :</b> menu Alliance → Membres, sur écran étroit.</p></div><ul class=\"notes\"><li>Réduit la taille du texte et les marges, puis rétrécit le tableau si besoin.</li><li>Sans effet sur ordinateur : seuls les écrans de 700 px de large ou moins sont concernés (une fenêtre d’ordinateur très étroite l’est aussi).</li><li>Sans effet sur la page Chasseurs, qui a son propre réglage (colonnes Rang, Technologie et Fourmilière masquées sur téléphone).</li><li>Désactive l’interrupteur pour retrouver l’affichage d’origine.</li></ul></section>\n<section class=\"mod\" id=\"inspecteur\"><div class=\"mod-top\"><div class=\"mod-label\"><span class=\"code\">INSPECTEUR</span></div><h2>Inspecteur de page</h2><p class=\"lead\">Copie les infos d’une page pour créer ou corriger un script : « Page », « Tout » ou « HTML » d’un élément. Désactivé par défaut.</p><p class=\"where\"><b>Où :</b> en bas à gauche de l’écran.</p></div><ul class=\"notes\"><li>Relis le texte copié avant de le partager : il peut contenir des données de ton compte.</li></ul></section><section class=\"mod\" id=\"scanner\"><div class=\"mod-top\"><div class=\"mod-label\"><span class=\"code\">SCANNER</span></div><h2>Scanner de style</h2><p class=\"lead\">Relève les couleurs, bordures, espacements et polices des pages du jeu, puis prépare un résumé et la charte graphique « Outil SFNL ». Désactivé par défaut.</p><p class=\"where\"><b>Où :</b> bouton 🎨 en bas à droite de l’écran.</p></div><ul class=\"notes\"><li>Chaque page visitée est relevée toute seule (Alliance, Membre, Armée…) : le résumé s’enrichit au fil de tes visites.</li><li>« Résumé lisible » et « Copier Résumé » donnent le texte à envoyer ; « Générer Charte » produit le code de la charte ; « Vider » efface les relevés.</li></ul></section>\n<h2 style=\"margin:28px 0 8px;border-bottom:2px solid var(--accent)\">Réglages</h2><section class=\"mod\" id=\"menu\"><div class=\"mod-top\"><div class=\"mod-label\"><span class=\"code\">MENU</span></div><h2>Menu Outils</h2><p class=\"lead\">Active ou désactive chaque module, affiche la version et cette aide.</p><p class=\"where\"><b>Où :</b> icône « Outils » du bandeau.</p></div><ul class=\"notes\"><li>Recharge la page après avoir coché ou décoché un module.</li><li>« Vérifier » compare avec la version sur GitHub ; « Mettre à jour » la télécharge (avec le Loader).</li><li>Le bouton ⓘ affiche la description d’un module.</li><li>« Tout activer / Tout désactiver » agit sur tous les modules sauf ceux de « Développement ».</li>\n<li>Les outils sont affichés sur deux colonnes, y compris sur téléphone ; ⓘ affiche la description.</li>\n</ul></section>\n<section class=\"mod\" id=\"mise-en-route\"><div class=\"mod-top\"><h2>Mise en route</h2></div><ol class=\"steps\"><li>Installe le script <b>Fourmizzz - Boîte à outils</b> dans Tampermonkey ou Userscripts.</li><li><b>Désactive les anciens scripts séparés</b> (Prévisions, Arrivées, Barre d’outils, Analyseur de chasse, Sujets par membre, Premier post, Chaîne TdC, Analyse (RC et Bilan TdC), Outils unifiés, Tableau de Bord, Profiler). Sinon tout s’affiche en double.</li><li>Recharge le jeu. Pour une correction ou un ajout, cite le nom du module.</li></ol></section>\n<footer>Maquettes illustratives : les écrans réels du jeu peuvent différer légèrement.</footer>\n</div>\n\n</body></html>";

  function ouvrir() {
    if (!hote) construire();
    const courante = infoVersionChargee();
    $('vc').textContent = courante.version;
    $('dc').textContent = courante.date ? '(' + courante.date + ')' : '';
    hote.style.display = '';
  }
  function fermer() { if (hote) hote.style.display = 'none'; }
  function basculer() { if (hote && hote.style.display !== 'none') fermer(); else ouvrir(); }

  ajouterBouton();
  setInterval(ajouterBouton, 1000);
});

})();
