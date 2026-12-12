// ==UserScript==
// @name         Fourmizzz - Boîte à outils
// @namespace    fourmizzz-boite-a-outils
// @version      1.3.4
// @description  Tous mes outils Fourmizzz en un seul script : prévisions de ressources, arrivées des attaques, barre d'outils du chat, analyseur de chasse, sujets par membre, bouton Replacer l'armée, export armée, menu Outils.
// @match        *://*.fourmizzz.fr/*
// @updateURL    https://raw.githubusercontent.com/Chutjetedis/Darkfourmis/main/boite-outils.js
// @downloadURL  https://raw.githubusercontent.com/Chutjetedis/Darkfourmis/main/boite-outils.js
// @run-at       document-end
// @noframes
// @grant        none
// ==/UserScript==

/* ════════════════════════════════════════════════════════════════════════════
   FOURMIZZZ - BOÎTE À OUTILS  (v1.0.0)
   Pour demander une correction, il suffit de citer le NOM DU MODULE ci-dessous.
   Chaque module est indépendant (variables séparées) : une panne dans l'un
   n'empêche pas les autres de fonctionner (erreur visible dans la console).

   MODULE 1 · PREVISIONS         Famine / entrepôt plein dans l'en-tête, « disponible dans… »
                                 (Construction, Laboratoire), ouvrières à 100 % du terrain
                                 (Ressources), bandeau « Compte + » décalé.
                                 Réglages : DELAI_VALIDATION, AUTO_VALIDER, DECALAGE_COMPTE_PLUS
   MODULE 2 · ARRIVEES           Lieu visé + heure d'arrivée des attaques, retour des chasses.
   MODULE 3 · BARRE-OUTILS       Barre de mise en forme (chat, messagerie) sans Compte+.
   MODULE 4 · ANALYSEUR-CHASSE   Bouton « Analyser la chasse » dans la messagerie.
   MODULE 5 · SUJETS-MEMBRES     Bouton épées : un sujet de forum par membre d'alliance.
   MODULE 6 · REPLACER-ARMEE     Page Armée : bouton « Replacer l'armée » (antisonde, repris d'Outiiil).
                                 Réglages : champs Terrain / Dôme à côté du bouton (défauts DEFAUT_TERRAIN, DEFAUT_DOME)
   MODULE 7 · EXPORT-ARMEE     Page Armée : bouton « Exporter armée » autonome (lieux, Armes/Bouclier, troupes, stats).
   MODULE 8 · MENU             Icône « Outils » dans le bandeau : activer/désactiver chaque module, version,
                                 forcer la mise à jour par le Loader.

   ANCIENS SCRIPTS à désactiver dans Tampermonkey (sinon doublons) :
   Prévisions de ressources, Arrivées & lieu des attaques, Barre d'outils chat & messagerie,
   Analyseur de chasse Fourmizzz, Sujets par membre d'alliance.
   ════════════════════════════════════════════════════════════════════════════ */

(function () {
"use strict";

// Modules que l'on peut activer / désactiver depuis le menu « Outils » (le menu lui-même reste toujours actif).
const MODULES = [
    {nom: "PREVISIONS", icone: "📈", titre: "Prévisions", aide: "Famine, entrepôt plein, « disponible dans… »"},
    {nom: "ARRIVEES", icone: "⚔️", titre: "Arrivées", aide: "Lieu et heure d'arrivée des attaques et chasses"},
    {nom: "BARRE-OUTILS", icone: "✏️", titre: "Barre d'outils", aide: "Mise en forme du chat et de la messagerie"},
    {nom: "ANALYSEUR-CHASSE", icone: "🔍", titre: "Analyseur de chasse", aide: "Bouton « Analyser la chasse »"},
    {nom: "SUJETS-MEMBRES", icone: "📋", titre: "Sujets par membre", aide: "Un sujet de forum par membre d'alliance"},
    {nom: "REPLACER-ARMEE", icone: "🛡️", titre: "Replacer l'armée", aide: "Antisonde sur la page Armée"},
    {nom: "EXPORT-ARMEE", icone: "📤", titre: "Exporter armée", aide: "Export texte de l'armée"}
];
const CLE_MODULES = "fz_boite_modules";
function lireDesactives() {
    try { const d = JSON.parse(localStorage.getItem(CLE_MODULES)); return d && typeof d === "object" ? d : {}; }
    catch (e) { return {}; }
}
function ecrireDesactives(d) { try { localStorage.setItem(CLE_MODULES, JSON.stringify(d)); } catch (e) {} }

// Lance un module en isolant ses erreurs (sauf s'il a été désactivé dans le menu « Outils »).
function lancer(nom, fonction) {
    if (MODULES.some((m) => m.nom === nom) && lireDesactives()[nom]) {
        console.info("[Fourmizzz - Boîte à outils] module " + nom + " désactivé (menu Outils)");
        return;
    }
    try { fonction(); }
    catch (e) { console.error("[Fourmizzz - Boîte à outils] module " + nom + " :", e); }
}

/* ════════════════════════════════════════════════════════════════════════════
   MODULE 1/7 · PREVISIONS — Prévisions de ressources
   ════════════════════════════════════════════════════════════════════════════ */
lancer('PREVISIONS', function () {
    "use strict";

    /* Règles du jeu (docs/research/ressources-et-entretien.md d'Optizzz) :
       - une ouvrière rapporte 1 ressource toutes les 30 min (48 par jour), par paquets ;
       - la champignonnière et la consommation de l'armée sont continues ;
       - la taxe de colonie (pourcentagePillage) s'applique à la récolte et à la champignonnière ;
       - un stock ne dépasse jamais la capacité de l'entrepôt.                                    */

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
            if (strong.previous