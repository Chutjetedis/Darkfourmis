// ==UserScript==
// @name         Fourmizzz - Boîte à outils
// @namespace    fourmizzz-boite-a-outils
// @version      1.3.3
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
            if (strong.previousSibling?.textContent?.includes(etiquette)) return entier(strong.textContent);
        }
        return null;
    }
    function lireChasses(doc, maintenant) {
        const chasses = [];
        for (const c of doc.querySelectorAll('span[id^="chasse_"]')) {
            const gain = /conquérir\s+([\d\s ]+)\s*cm/.exec(c.parentElement?.textContent || "");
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
            const m = /Capacité actuelle\s*:\s*([\d\s ]+)/.exec(ligne?.description?.textContent || "");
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

    /* ---------- Moteur de prévision (port de forecast.ts) ---------- */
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
                const vide