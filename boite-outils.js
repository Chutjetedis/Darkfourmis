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
   FOURMIZZZ - BOÎTE À OUTILS  (v1.3.4)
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
            const proche = (t) => t !== null && t - maintenant <= 30 * DAY;   // au-delà de 30 j, l'alerte ne sert à rien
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
    const DELAI_VALIDATION = 1000;   // attente (ms) avant le clic automatique sur « Valider »
    const AUTO_VALIDER = true;   // false : on remplit seulement le champ, sans cliquer sur « Valider »
    function ajusterOuvrieres(stock) {
        const nour = document.querySelector("#RecolteNourriture"), mat = document.querySelector("#RecolteMateriaux");
        if (!nour || !mat) return;
        const m = /travaillent sur\s*([\d\s  ]+)\s*cm/i.exec(document.body.textContent);
        if (!m) return;
        const terrain = entier(m[1]);
        const cible = Math.max(0, Math.min(terrain, stock.workers) - entier(nour.value));
        if (!terrain || entier(mat.value) === cible) return;
        const remplir = () => {
            mat.value = String(cible);   // sans séparateur de milliers : le jeu le refuse
            // on simule une vraie saisie pour que le script du jeu enregistre le changement
            for (const type of ["focus", "keydown", "input", "keyup", "change", "blur"]) mat.dispatchEvent(new Event(type, {bubbles: true}));
            mat.value = String(cible);   // au cas où le jeu aurait remis des espaces
        };
        remplir();
        if (!AUTO_VALIDER) return;
        // garde-fou : jamais deux validations automatiques de suite pour la même valeur en moins de 10 s
        const cleAuto = cle("auto_ouvrieres");
        try {
            const dernier = JSON.parse(sessionStorage.getItem(cleAuto));
            if (dernier && dernier.cible === cible && Date.now() - dernier.t < 10000) return;
            sessionStorage.setItem(cleAuto, JSON.stringify({cible, t: Date.now()}));
        } catch (e) {}
        setTimeout(() => {
            remplir();   // le jeu a pu réécrire le champ pendant le chargement
            // le bouton « Valider » peut être un input, un button ou un lien : on le cherche par son texte
            const racine = mat.form || mat.closest("form") || mat.parentElement?.parentElement || document;
            const bouton = [...racine.querySelectorAll('input[type="submit"], input[type="button"], button, a, [onclick]')]
                .find((b) => /valider/i.test((b.value || "") + " " + b.textContent))
                || racine.querySelector('input[type="submit"], button[type="submit"]');
            if (bouton) bouton.click();
        }, DELAI_VALIDATION);
    }

    /* ---------- Bandeau « Compte + » : le descendre pour ne plus cacher l'en-tête ---------- */
    const DECALAGE_COMPTE_PLUS = 22;   // en pixels ; 0 pour désactiver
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
        setInterval(rafraichir, 30000);   // seuls les décomptes avancent
    }
    demarrer().catch(() => {});
}); // fin MODULE 1 · PREVISIONS

/* ════════════════════════════════════════════════════════════════════════════
   MODULE 2/7 · ARRIVEES — Arrivées & lieu des attaques
   ════════════════════════════════════════════════════════════════════════════ */
lancer('ARRIVEES', function () {
    "use strict";

    /* Repères du jeu (relevés dans Outiiil) :
       - attaque en cours : <span id="attaque_N"> ; l'élément précédent contient le pseudo
         (avec un lien si c'est une vraie attaque, sans lien si c'est un renfort) ;
         un élément suivant contient « (SECONDES, … » : le temps restant.
       - chasse en cours  : <span id="chasse_N"> ; le temps restant est dans l'élément
         qui suit son parent (« reste(SECONDES, … »).                                    */

    const PSEUDO = () => document.querySelector("#pseudo")?.textContent.trim() || "";
    const CLE = () => "fz_attaques_v2:" + PSEUDO();
    const MOIS = ["janv.", "févr.", "mars", "avr.", "mai", "juin", "juil.", "août", "sept.", "oct.", "nov.", "déc."];
    const EXPIRATION_ATTENTE = 6 * 3600 * 1000;   // un envoi non retrouvé dans la liste est oublié après 6 h
    const CONSERVATION_ABSENTES = 24 * 3600 * 1000;

    const p2 = (n) => String(n).padStart(2, "0");
    const norm = (s) => String(s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/\s+/g, " ").trim().toLowerCase();
    const hhmm = (d) => p2(d.getHours()) + "h" + p2(d.getMinutes());
    const dateLongue = (d) => d.getDate() + " " + MOIS[d.getMonth()] + " à " + hhmm(d) + "m" + p2(d.getSeconds()) + "s";
    // Heure du rapport de combat : minute suivante (même règle qu'Outiiil).
    const heureRC = (d) => { const r = new Date(d.getTime() + 60000); r.setSeconds(0, 0); return r; };

    /* ---------- État mémorisé ---------- */
    function lireEtat() {
        try {
            const e = JSON.parse(localStorage.getItem(CLE()));
            return {attente: Array.isArray(e?.attente) ? e.attente : [], ids: e?.ids && typeof e.ids === "object" ? e.ids : {}};
        } catch (e) { return {attente: [], ids: {}}; }
    }
    function ecrireEtat(etat) {
        try { localStorage.setItem(CLE(), JSON.stringify(etat)); } catch (e) {}
    }

    /* ---------- Enregistrement d'un envoi ---------- */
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

    // 1) Lanceur de flood (envois par fetch) : on n'enregistre que si le jeu confirme l'envoi.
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
    // 2) Envoi normal du formulaire d'attaque.
    document.addEventListener("submit", (e) => {
        const f = e.target;
        if (!f || !f.querySelector) return;
        const cible = f.querySelector("input[name='pseudoCible']");
        const lieu = f.querySelector("[name='lieu']");
        if (cible && lieu) enregistrerEnvoi(cible.value, lieu.value, f);
    }, true);

    /* ---------- Lecture du temps restant ---------- */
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
        s.style.cssText = "font-weight:bold;color:#7a3b00;font-size:.9em";
        s.textContent = texte;
        if (titre) s.title = titre;
        ancre.parentNode.insertBefore(s, ancre.nextSibling);
    }

    // Élément qui précède le compte à rebours (il peut être enveloppé dans un <b>, etc.).
    function elementPrecedent(span) {
        let n = span;
        for (let k = 0; n && k < 3 && n.id !== "centre"; k++, n = n.parentElement) {
            if (n.previousElementSibling && n.previousElementSibling.nodeName !== "BR") return n.previousElementSibling;
        }
        return null;
    }

    /* ---------- Attaques en cours ---------- */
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

        // Attribution du lieu aux nouvelles attaques (une seule fois par identifiant, puis mémorisé).
        const nouvelles = attaques.filter((a) => a.normale && a.cible && a.lecture && !etat.ids[a.id]);
        const parCible = new Map();
        nouvelles.forEach((a) => { if (!parCible.has(a.cible)) parCible.set(a.cible, []); parCible.get(a.cible).push(a); });
        for (const [cible, liste] of parCible) {
            // Les identifiants croissent avec l'ordre d'envoi : le plus petit = le plus ancien.
            liste.sort((a, b) => (Number(a.id.replace(/\D/g, "")) - Number(b.id.replace(/\D/g, ""))) || (a.lecture.reste - b.lecture.reste));
            const envois = etat.attente.filter((r) => r.cible === cible).sort((a, b) => a.t - b.t);
            const retenus = envois.slice(-liste.length);
            const decalage = liste.length - retenus.length;
            liste.forEach((a, j) => {
                const r = retenus[j - decalage];
                if (r) etat.ids[a.id] = {lieu: r.lieu, vu: Date.now()};
            });
            if (retenus.length) {
                const dernier = retenus[retenus.length - 1].t;
                etat.attente = etat.attente.filter((r) => !(r.cible === cible && r.t <= dernier));
            }
        }
        // Nettoyage : identifiants disparus de la liste depuis plus de 24 h.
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
            const verbe = a.normale ? "arrive" : "arrivent";
            inserer(a.lecture.ancre,
                " " + (lieu ? "[" + lieu + "] " : "") + "· " + verbe + " le " + dateLongue(arrivee) + " (RC " + hhmm(heureRC(arrivee)) + ")",
                lieu ? "Lieu enregistré à l'envoi" : "Lieu inconnu (attaque envoyée avant l'installation du script ou depuis un autre appareil)");
        }
    }

    /* ---------- Chasses en cours ---------- */
    function traiterChasses() {
        document.querySelectorAll("span[id^='chasse_']").forEach((span) => {
            if (span.dataset.fzInfo) return;
            span.dataset.fzInfo = "1";
            const lecture = trouverReste(span);
            if (!lecture) return;
            const retour = new Date(Date.now() + lecture.reste * 1000);
            inserer(lecture.ancre, " · retour le " + dateLongue(retour) + " (RC " + hhmm(heureRC(retour)) + ")");
        });
    }

    function executer() {
        // Ancienne version intégrée à « Outils unifiés » 1.5.4 : on évite le doublon.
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
   MODULE 3/7 · BARRE-OUTILS — Barre d'outils chat & messagerie
   ════════════════════════════════════════════════════════════════════════════ */
lancer('BARRE-OUTILS', function () {
    "use strict";

    /* Champs équipés (ids relevés dans Outiiil) :
       - chat                : #message
       - nouveau message     : #message_envoi
       - réponse messagerie  : #champ_reponse_<id>                                  */
    const SELECTEUR_CHAMPS = "#message, #message_envoi, textarea[id^='champ_reponse_']";

    // Le Compte+ a déjà sa propre barre ; Outiiil aussi : on ne double pas.
    function compteDejaEquipe() {
        const plus = document.querySelector("#menuComptePlus a.boutonStatJoueur");
        return !!(plus && plus.textContent.trim() === "Stat");
    }
    const outiiilActif = () => !!document.querySelector("#o_msgB, [id^='o_colorMess'], #o_toolbarOutiiil");

    const ICONES = "images/BBCode/"; // icônes natives du jeu
    const COULEUR_DEFAUT = "#cc0000";

    /* ---------- Mise en forme ---------- */
    // Syntaxe confirmée : [b] [i] [u] [img] [url=] [player] [ally] [quote] + [color=#hex]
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

    // Entoure la sélection ; sans sélection, place le curseur entre les balises.
    function envelopper(champ, ouvrante, fermante) {
        const sel = selection(champ);
        inserer(champ, ouvrante + sel + fermante, sel ? undefined : ouvrante.length);
    }
    // Idem, mais demande le contenu si rien n'est sélectionné.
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

    /* ---------- Style ---------- */
    const style = document.createElement("style");
    style.textContent = `
        .fz-barre{display:flex;flex-wrap:wrap;align-items:center;gap:4px;margin:3px 0;text-align:left}
        .fz-barre .fz-b{all:unset;box-sizing:border-box;cursor:pointer;min-width:24px;height:24px;padding:0 4px;display:inline-flex;align-items:center;justify-content:center;border-radius:4px;color:#30200d;font:700 14px Arial,sans-serif}
        .fz-barre .fz-b:hover{background:rgba(0,0,0,.15)}
        .fz-barre .fz-b img{height:16px;vertical-align:middle}
        .fz-barre .fz-i{font-style:italic;font-family:Georgia,serif}
        .fz-barre .fz-u{text-decoration:underline}
        .fz-barre input[type=color]{width:26px;height:24px;padding:0;border:0;background:none;cursor:pointer}
    `;
    document.head.appendChild(style);

    /* ---------- Barre ---------- */
    function bouton(contenu, titre, action, classe) {
        const b = document.createElement("button");
        b.type = "button";
        b.className = "fz-b" + (classe ? " " + classe : "");
        b.title = titre;
        if (typeof contenu === "string") b.textContent = contenu;
        else b.appendChild(contenu);
        b.addEventListener("mousedown", (e) => e.preventDefault()); // garde focus + sélection
        b.addEventListener("click", (e) => { e.preventDefault(); e.stopPropagation(); action(); });
        return b;
    }
    function icone(fichier, hauteur) {
        const i = document.createElement("img");
        i.src = ICONES + fichier;
        if (hauteur) i.height = hauteur;
        return i;
    }

    /* ---------- Couleur mémorisée (chat d'alliance) ---------- */
    const CLE_COULEUR = "fz_barre_couleur", CLE_AUTO = "fz_barre_auto";
    function chatAlliance() {
        const titre = document.querySelector(".titre");
        return !!titre && /alliance/i.test(titre.textContent);
    }
    // Entoure tout le message avant l'envoi (Entrée ou bouton Envoyer), sans double application.
    function installerCouleurAuto(champ, couleurActive) {
        const colorier = () => {
            const c = couleurActive();
            const v = champ.value;
            if (!c || !v.trim() || /^\[color=/i.test(v.trim())) return;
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

        // Chat d'alliance : la couleur est mémorisée et appliquée à chaque message envoyé.
        const modeAuto = champ.id === "message" && chatAlliance();
        let auto = null;
        if (modeAuto) {
            auto = document.createElement("label");
            auto.title = "Colorier automatiquement chaque message envoyé";
            auto.style.cssText = "font:12px Arial,sans-serif;color:#30200d;cursor:pointer;white-space:nowrap";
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

    /* ---------- Installation ---------- */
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

    let minuteur = null;
    // Les réponses de messagerie apparaissent à l'ouverture d'une conversation (ajax).
    new MutationObserver(() => { clearTimeout(minuteur); minuteur = setTimeout(balayer, 200); })
        .observe(document.body, {childList: true, subtree: true});
    balayer();
}); // fin MODULE 3 · BARRE-OUTILS

/* ════════════════════════════════════════════════════════════════════════════
   MODULE 4/7 · ANALYSEUR-CHASSE — Analyseur de chasse
   ════════════════════════════════════════════════════════════════════════════ */
lancer('ANALYSEUR-CHASSE', function () {
'use strict';
if (window.top !== window.self) return;

// [nom, vie, attaque, défense, temps de ponte HB en secondes], dans l'ordre des pertes
const UNITS = [
  ['Jeune Soldate Naine', 8, 3, 2, 300], ['Soldate Naine', 10, 5, 4, 450], ['Naine d’Élite', 13, 7, 6, 570],
  ['Jeune Soldate', 16, 10, 9, 740], ['Soldate', 20, 15, 14, 1000], ['Concierge', 30, 1, 25, 1410],
  ['Concierge d’Élite', 40, 1, 35, 1410], ['Artilleuse', 10, 30, 15, 1440], ['Artilleuse d’Élite', 12, 35, 18, 1520],
  ['Soldate d’Élite', 27, 24, 23, 1450], ['Tank', 35, 55, 1, 1860], ['Tank d’Élite', 50, 80, 1, 1860],
  ['Tueuse', 50, 50, 50, 2740], ['Tueuse d’Élite', 55, 55, 55, 2740]];

// Comparaison sans accents, apostrophes typographiques ni pluriels
const key = s => s.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[’‘]/g, "'")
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

// Nourriture repérée à partir de « carcasses », quels que soient les séparateurs du nombre
const FOOD = /carcasses\D{0,100}?(\d(?:[\d\s.,'-‍]*\d)?)/gi;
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
                :host {
                    --fz-fond: #dfc28a;
                    --fz-titre: #d6a54b;
                    --fz-carte: #d3ac65;
                    --fz-succes: #69a849;
                    --fz-echec: #d77959;
                    --fz-neutre: #c9b083;
                    --fz-bordure: #88602c;
                    --fz-texte: #38240e;
                    --fz-texte-secondaire: #725d34;
                    --fz-alerte: #a32d46;                    
                    --fz-saisie: #eddbaf;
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
                    --fz-rayon-panneau: 16px;
                    --fz-rayon-carte: 10px;
                    --fz-rayon-bouton: 8px;
                    --fz-espacement: 8px;
                    --fz-padding: 10px;
                    --fz-police: Arial, sans-serif;
                    /* Ajustement global des tailles de police */
                    --fz-taille-ajustement: 1px;

                    /* Tailles de police communes */
                    --fz-taille-11: calc(11px + var(--fz-taille-ajustement));
                    --fz-taille-12: calc(12px + var(--fz-taille-ajustement));
                    --fz-taille-13: calc(13px + var(--fz-taille-ajustement));
                    --fz-taille-14: calc(14px + var(--fz-taille-ajustement));
                    --fz-taille-15: calc(15px + var(--fz-taille-ajustement));
                    --fz-taille-16: calc(16px + var(--fz-taille-ajustement));
                    --fz-taille-18: calc(18px + var(--fz-taille-ajustement));

                    --fz-taille-texte: var(--fz-taille-14);                    
                }
                .fz-panneau,
                .fz-panneau * { box-sizing: border-box; }
                .fz-panneau[hidden],
                .fz-panneau [hidden] { display: none !important; }
                .fz-panneau {
                    position: fixed;
                    top: 4vh;
                    left: 0;
                    right: 0;
                    margin: 0 auto;
                    width: 92vw;
                    max-width: 900px;
                    max-height: 85vh;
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
                .fz-entete {
                    position: relative;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    flex-shrink: 0;
                    padding: 10px 85px;
                }
                .fz-titre {
                    background: var(--fz-gradient-titre);
                    box-shadow: var(--fz-ombre-relief);
                    text-shadow: var(--fz-ombre-texte);                    
                    border: 1px solid var(--fz-bordure);
                    border-radius: 30px;
                    padding: 7px 20px;
                    min-width: 55%;
                    font-size: var(--fz-taille-15);
                    font-weight: 600;
                    text-align: center;
                    text-transform: uppercase;
                }
                .fz-corps { overflow: auto; min-height: 0; padding: var(--fz-padding); }
                .fz-actions { display: flex; flex-wrap: wrap; justify-content: center; gap: var(--fz-espacement); margin-bottom: 8px; }
                .fz-panneau button.fz-bouton {
                    background: var(--fz-gradient-bouton);
                    box-shadow: var(--fz-ombre-relief);
                    text-shadow: var(--fz-ombre-texte);
                    transition: box-shadow 0.15s, transform 0.15s;                    
                    color: var(--fz-texte);
                    border: 1px solid var(--fz-bordure);
                    border-radius: var(--fz-rayon-bouton);
                    padding: 7px 12px;
                    font: 600 var(--fz-taille-13) var(--fz-police);
                    cursor: pointer;
                }
                .fz-panneau button.fz-bouton:hover { background: var(--fz-gradient-survol); }
                .fz-panneau button.fz-bouton:active { box-shadow: var(--fz-ombre-creuse); transform: translateY(1px); }
                .fz-fermer { position: absolute; right: 10px; }
                .fz-cartes {
                    display: grid;
                    grid-template-columns: repeat(
                        auto-fit, minmax(100px, 1fr)
                    );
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
                    background: var(--fz-gradient-carte);
                    border: 1px solid #b89a5e;
                    box-shadow: var(--fz-ombre-relief);
                    text-shadow: var(--fz-ombre-texte);                    
                    border-radius: var(--fz-rayon-carte);
                    text-align: center;
                }
                .fz-carte strong { font-size: var(--fz-taille-16); font-weight: 600; }
                .fz-detail { margin: 7px 0; border-radius: var(--fz-rayon-carte); overflow: hidden; box-shadow: 0 2px 4px #5b431c33; }
                .fz-detail > summary { padding: 8px 12px;  background: var(--fz-gradient-carte); border-radius: var(--fz-rayon-carte); box-shadow: inset 0 1px 2px #ffffff80; text-shadow: var(--fz-ombre-texte); cursor: pointer; overflow-wrap: anywhere; }
                .fz-detail[open] { box-shadow: inset 0 0 0 1px var(--fz-bordure); }
                .fz-succes,
                .fz-detail.fz-succes > summary {
                    background: var(--fz-gradient-succes);
                }
                .fz-echec,
                .fz-detail.fz-echec > summary {
                    background: var(--fz-gradient-echec);
                }
                .fz-neutre,
                .fz-detail.fz-neutre > summary {
                    background: var(--fz-gradient-neutre);
                }
                .fz-panneau textarea.fz-saisie {
                    width: 100%;
                    min-height: 125px;
                    resize: vertical;
                    background: var(--fz-saisie);
                    color: var(--fz-texte);
                    border: 1px solid var(--fz-bordure);
                    border-radius: var(--fz-rayon-carte);
                    padding: 10px;
                    font: var(--fz-taille-13) Consolas, monospace;
                    box-shadow: var(--fz-ombre-creuse);
                }
                .fz-panneau table { width: 100%; border-collapse: collapse; margin: 10px 0; font-size: var(--fz-taille-12); }
                .fz-panneau th,
                .fz-panneau td { border-bottom: 1px solid var(--fz-bordure); padding: 6px; text-align: right; white-space: nowrap; }
                .fz-panneau th:first-child,
                .fz-panneau td:first-child { text-align: left; }
                .fz-panneau small,
                .fz-note { color: var(--fz-texte-secondaire); }
                .fz-note { margin: 8px 0; }
                .fz-alerte { color: var(--fz-alerte); }
                @media (max-width: 650px) { .fz-panneau { top: 2vh; width: 96vw; max-height: 90vh; }
                    .fz-entete { padding: 10px 75px 10px 8px; }
                    .fz-titre { width: 100%; padding: 7px; font-size: var(--fz-taille-13); }
                    .fz-carte { padding: 6px 3px; font-size: var(--fz-taille-12); }
                    .fz-carte strong { font-size: var(--fz-taille-14); }
                }
.app{display:none;text-align:left}
.cartes3{grid-template-columns:repeat(3,minmax(0,1fr))}
.cartes3 .fz-carte:last-child:nth-child(3n+1){grid-column:1/-1}
.cartes3 strong{overflow-wrap:anywhere;max-width:100%}
.interieur{padding:10px;background:var(--fz-fond);overflow-x:auto}
.bloc{padding:var(--fz-padding);border-radius:var(--fz-rayon-carte);background:var(--fz-carte);border-left:4px solid var(--fz-succes);margin:10px 0}
.wrap{overflow-x:auto}
#tdp{width:5em;background:var(--fz-saisie);color:var(--fz-texte);border:1px solid var(--fz-bordure);border-radius:var(--fz-rayon-bouton);padding:5px 8px;font:inherit}
.center{text-align:center}
.pos,.neg{display:inline-block;padding:1px 6px;border-radius:6px;background:#fff4d9;font-weight:700}
.pos{color:#1e5c12}.neg{color:#9c0f20}
</style>
<section class="app fz-panneau">
<div class="fz-entete"><strong class="fz-titre">Analyse de chasse</strong><button type="button" id="close" class="fz-bouton fz-fermer">Fermer</button></div>
<div class="fz-corps">
<div class="center"><p><label>Niveau TdP (Ponte + Couveuse + Solarium ; 0 = HB) <input id="tdp" type="number" min="0" value="0"></label></p>
<p><button type="button" id="levels" class="fz-bouton">Relire mes niveaux</button> <small id="status"></small></p></div>
<div id="input"><div class="fz-actions"><button type="button" id="go" class="fz-bouton">Analyser le texte</button></div>
<textarea id="text" class="fz-saisie" placeholder="Collez ici un ou plusieurs rapports de chasse…"></textarea></div>
<div id="out"></div>
<div id="after" class="fz-actions" hidden><button type="button" id="edit" class="fz-bouton">Modifier la saisie</button><button type="button" id="clear" class="fz-bouton">Nouvelle analyse</button></div>
</div></section>`;
const $ = id => root.getElementById(id);
const f = n => Math.round(n).toLocaleString('fr-FR');
const signed = n => (n > 0 ? '+' : '') + f(n);
// Couleur réservée au tableau « Évolution nette » : vert pour un gain, rouge pour une perte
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
$('go').onclick = () => {
  const {ok, errors, found, announced, allFood} = analyseAll($('text').value);
  const out = $('out');
  const done = ok.length > 0;
  $('input').hidden = done; $('after').hidden = !done;
  if (!ok.length) { out.innerHTML = '<p class="fz-alerte">Aucune chasse reconnue.</p><p id="err"></p>'; $('err').textContent = errors.join(' ; '); return; }
  const tdp = Math.max(0, Number($('tdp').value) || 0);
  // Niveaux : on retient la chasse où tes pertes sont les plus grandes (arrondi le plus fiable)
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
// Lignes .ligneAmelioration. Laboratoire : 0 = Technique de ponte.
// Construction : 3 = Couveuse, 4 = Solarium.
async function readLevels(url, indexes) {
  const res = await fetch(url, {credentials: 'same-origin'});
  if (!res.ok) throw new Error();
  const rows = new DOMParser().parseFromString(await res.text(), 'text/html').querySelectorAll('.ligneAmelioration');
  return indexes.map(i => {
    const m = rows[i]?.querySelector('.niveau_amelioration')?.textContent.match(/\d+/);
    if (!m) throw new Error();
    return Number(m[0]);
  });
}
let reading = null;
function readTdp() {
  if (!reading) reading = (async () => {
    $('status').textContent = 'Lecture des niveaux…';
    try {
      const [[ponte], [couveuse, solarium]] = await Promise.all([
        readLevels('/laboratoire.php', [0]), readLevels('/construction.php', [3, 4])]);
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
function openPanel() {
  panel.style.display = 'flex';
  if (!loaded) { loaded = true; readTdp(); }
}
$('close').onclick = () => { panel.style.display = 'none'; };

// Messagerie : le contenu d'une conversation suit de près la ligne de son titre
function boxOf(row) {
  for (let el = row.nextElementSibling; el && !el.querySelector('.td_objet'); el = el.nextElementSibling) {
    const box = el.matches('.contenu_conversation') ? el : el.querySelector('.contenu_conversation');
    if (box) return box;
  }
  return null;
}
const countOf = box => box ? box.querySelectorAll('.message').length : 0;
// On lit toute la conversation : certaines lignes peuvent être hors de .message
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
// Plus petit élément affichant « Voir les messages précédents »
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
    // Même effet qu'un clic sur le titre (le message passe en lu)
    if (!countOf(boxOf(row))) (cell.querySelector('a, [onclick]') || cell).click();
    if (!await waitFor(() => countOf(boxOf(row)))) {
      $('out').innerHTML = '<p class="fz-alerte">Le message ne s’est pas chargé. Ouvre-le à la main, puis reclique sur le bouton.</p>';
      return;
    }
    await sleep(500);
    // Affiche les expéditions précédentes, avec une limite et un arrêt si rien ne change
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
    button.textContent = 'Analyser la chasse';
    button.style.cssText = 'margin-left:8px;padding:3px 10px;background:linear-gradient(180deg,#f5d99b,#c99b4e);color:#38240e;border:1px solid #88602c;border-radius:8px;cursor:pointer;font:600 12px Arial,sans-serif';
    button.addEventListener('click', e => { e.preventDefault(); e.stopPropagation(); analyseRow(cell); });
    cell.append(button);
  }
}
new MutationObserver(addButtons).observe(document.body, {childList: true, subtree: true});
addButtons();
}); // fin MODULE 4 · ANALYSEUR-CHASSE

/* ════════════════════════════════════════════════════════════════════════════
   MODULE 5/7 · SUJETS-MEMBRES — Sujets par membre d'alliance
   ════════════════════════════════════════════════════════════════════════════ */
lancer('SUJETS-MEMBRES', function () {
  'use strict';

  /* ================= RÉGLAGES À ADAPTER ================= */

  // Le paramètre jt (jeton de session) est repris depuis les liens de la page courante.
  const getJt = () => {
    const a = document.querySelector('a[href*="jt="]');
    const m = a && a.href.match(/[?&]jt=([^&#]+)/);
    return m ? m[1] : '';
  };
  const ALLIANCE_URL = (tag) => {
    const jt = getJt();
    return `/classementAlliance.php?alliance=${encodeURIComponent(tag)}` + (jt ? `&jt=${jt}` : '');
  };

  // Titre du sujet créé pour chaque membre.
  const TITLE_TEMPLATE = (pseudo) => `${pseudo} (OSD: / OSL: )`;

  // Message du premier post.
  const BODY_TEMPLATE = (pseudo) =>
    `[player]${pseudo}[/player]\nOSD :\nOSL :\nTDP :\nArmes :\nBouclier :\nVA :\nVC :\nArmée :`;

  // Pause entre deux créations (ms).
  const DELAY_MS = 300;

  // Sélecteur du titre de la section (sinon le script demande le nom).
  const SECTION_TITLE_SELECTOR = 'h1, h2, .titre_forum, .forum_titre';

  // Mots reconnus sur le bouton d'envoi du formulaire.
  const SUBMIT_RE = /envoyer|poster|valider|créer|creer|publier|ajouter|enregistrer|^ok$/i;
  const CANCEL_RE = /annuler|fermer|retour/i;

  /* ================= ICÔNE : épées croisées ================= */

  const swordSvg = (mirror, color) => {
    const X = (v) => (mirror ? 32 - v : v);
    const ln = (a, b, c, d, w, s) =>
      `<line x1="${X(a)}" y1="${b}" x2="${X(c)}" y2="${d}" stroke="${s}" stroke-width="${w}" stroke-linecap="round"/>`;
    const ci = (a, b, r, f) => `<circle cx="${X(a)}" cy="${b}" r="${r}" fill="${f}"/>`;
    return (
      // contours noirs
      ln(5, 5, 17, 17, 7.5, '#000') + ln(15.5, 22.5, 22.5, 15.5, 4.6, '#000') +
      ln(20, 20, 25, 25, 5, '#000') + ci(26.5, 26.5, 3.6, '#000') +
      // lame, garde, poignée, pommeau
      ln(5, 5, 17, 17, 4.5, color) + ln(15.5, 22.5, 22.5, 15.5, 2.2, '#f0c64b') +
      ln(20, 20, 25, 25, 2.6, '#4a4a4a') + ci(26.5, 26.5, 2.2, '#f0c64b')
    );
  };
  const ICON_HTML =
    '<svg width="18" height="18" viewBox="0 0 32 32" style="display:block">' +
    swordSvg(false, '#e8262f') + swordSvg(true, '#5594fa') + '</svg>';

  /* ====================================================== */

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

  // Bouton "Nouveau sujet" du forum : <div onclick="xajax_NouveauSujet('65329')">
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

  // Crée UN sujet en pilotant l'interface du forum.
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

  // Bouton placé à gauche de la bulle (bulle / ? / clé à molette), tous flottants à droite.
  function addButton() {
    if (document.getElementById('fzz-sujets-btn')) return;
    if (!findNewTopicBtn()) return;

    const btn = document.createElement('span');
    btn.id = 'fzz-sujets-btn';
    btn.className = 'categorie_forum';
    btn.title = "Créer un sujet par membre de l'alliance";
    btn.innerHTML = ICON_HTML;
    btn.onclick = () => run(btn);

    const bubble = document.querySelector('[onclick*="marquerCommeLu"][class*="categorie_forum"]');
    if (bubble && bubble.parentElement) {
      btn.style.cssText =
        'border:solid;border-width:1px;padding:3px;margin-left:5px;margin-right:5px;float:right;cursor:pointer;font-size:11px;line-height:18px;';
      // Un float:right placé après la bulle dans le DOM s'affiche à gauche de celle-ci
      bubble.insertAdjacentElement('afterend', btn);
    } else {
      btn.style.cssText =
        'position:fixed;top:60px;right:15px;z-index:999999;padding:6px;background:#fff;' +
        'border:2px solid #333;border-radius:4px;cursor:pointer;';
      document.body.appendChild(btn);
    }
  }

  addButton();
  setInterval(addButton, 1000);
}); // fin MODULE 5 · SUJETS-MEMBRES

/* ══════════════════════════════════════════════════════════════════════
   MODULE 6/7 · REPLACER-ARMEE — Bouton « Replacer l'armée » (page Armée)
   Logique reprise d'Outiiil : tout part en Loge, puis quelques unités de la plus
   petite unité disponible reviennent au Dôme et au Terrain de chasse (±10 %).
   ══════════════════════════════════════════════════════════════════════ */
lancer('REPLACER-ARMEE', function () {
  'use strict';

  if (!location.pathname.toLowerCase().endsWith('/armee.php')) return;

  /* ============ RÉGLAGES PAR DÉFAUT ============ */
  // Modifiables directement sur la page Armée (champs à côté du bouton, mémorisés dans le navigateur).
  const DEFAUT_TERRAIN = 1;      // unités à laisser au terrain de chasse
  const DEFAUT_DOME = 0;         // unités à laisser au dôme
  /* ============================================= */
  const DEBUG = false;           // true : affiche le détail des échanges avec le jeu et ne recharge pas la page
  const CLE_REGLAGES = 'bao_replacer_armee';
  const lireReglages = () => {
    try {
      const r = JSON.parse(localStorage.getItem(CLE_REGLAGES));
      if (r && Number.isInteger(r.terrain) && Number.isInteger(r.dome) && r.terrain >= 0 && r.dome >= 0) return r;
    } catch (e) { /* stockage indisponible : valeurs par défaut */ }
    return { terrain: DEFAUT_TERRAIN, dome: DEFAUT_DOME };
  };
  const ecrireReglages = (r) => { try { localStorage.setItem(CLE_REGLAGES, JSON.stringify(r)); } catch (e) { /* ignoré */ } };
  let ANTISONDE_TERRAIN = lireReglages().terrain;
  let ANTISONDE_DOME = lireReglages().dome;

  // Identifiant de chaque unité dans le jeu, dans l'ordre JSN, SN, NE, JS, S, C, CE, A, AE, SE, Tk, TkE, Tu, TuE
  const ID_JEU = [1, 2, 3, 4, 5, 6, 14, 7, 8, 9, 10, 13, 11, 12];
  const NOMS = ["jeune soldate naine", "soldate naine", "naine d'elite", "jeune soldate", "soldate", "concierge",
    "concierge d'elite", "artilleuse", "artilleuse d'elite", "soldate d'elite", "tank", "tank d'elite", "tueuse", "tueuse d'elite"];
  const cle = (s) => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[’‘]/g, "'")
    .toLowerCase().trim().split(/\s+/).map((w) => w.replace(/s$/, '')).join(' ');
  const CLES = NOMS.map(cle);
  const num = (t) => parseInt(String(t || '').replace(/\D/g, ''), 10) || 0;

  const lignes = Array.from(document.querySelectorAll('.simulateur tr[align=center]')).slice(0, 14);
  const champT = document.getElementById('t');
  const premiereLigne = document.querySelector('.simulateur tr');
  if (lignes.length < 14 || !champT || !premiereLigne || document.getElementById('bao_replacerArmee')) return;

  // Effectifs par unité (terrain, dôme, loge), rangés dans l'ordre de ID_JEU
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
  // Mise en page d'origine, compacte (une seule ligne, alignée à droite)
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
    // Lecture des quantités saisies (entiers ≥ 0), mémorisées pour la prochaine fois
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
    // Jeton de sécurité de la page : renouvelé avec chaque réponse du jeu s'il change
    let securite = champT.name + '=' + encodeURIComponent(champT.value);
    // Effectif de l'unité choisie (terrain / dôme / loge) lu dans une page renvoyée par le jeu
    const etat = (doc) => {
      const l = Array.from(doc.querySelectorAll('.simulateur tr[align=center]')).slice(0, 14);
      const tr = l.find((x, i) => { const n = x.querySelector('.pas_sur_telephone'); const k = n ? CLES.indexOf(cle(n.textContent)) : i; return (k < 0 ? i : k) === ind; });
      if (!tr) return 'ligne introuvable';
      const tds = Array.from(tr.querySelectorAll('td'));
      let d = 0; tds.slice(3, tds.length - 2).forEach((td) => { const v = num(td.textContent); if (v) d = v; });
      return 'terrain ' + num(tr.querySelector('td:nth-child(3) span')?.textContent) + ', dôme ' + d + ', loge ' + num(tds[tds.length - 2]?.textContent);
    };
    // Requête GET comme les liens de la page Armée ; renvoie le texte de la réponse du jeu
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
    // Message d'erreur éventuel du jeu dans la réponse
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
   MODULE 7/7 · EXPORT-ARMEE — Export autonome de l'armée (page Armée)
   Calcule et exporte les niveaux des lieux, Armes/Bouclier, troupes et
   statistiques (Vie, Attaque, Défense, Conso/jour) en texte brut.
   ══════════════════════════════════════════════════════════════════════ */
lancer('EXPORT-ARMEE', function () {
  'use strict';

  if (!location.pathname.toLowerCase().endsWith('/armee.php')) return;
  if (document.getElementById('bao_exportArmeeBtn')) return;

    const DECALAGE_BOUTON = -8;   // position verticale du bouton en pixels : 0 = dans le tableau, plus négatif = plus haut
    const NB_LIEUX = 3;
    const NOMS_UNITES = [
      'Jeune Soldate Naine', 'Soldate Naine', 'Naine d’Élite',
      'Jeune Soldate', 'Soldate', 'Concierge', 'Concierge d’Élite',
      'Artilleuse', 'Artilleuse d’Élite', 'Soldate d’Élite',
      'Tank', 'Tank d’Élite', 'Tueuse', 'Tueuse d’Élite'
    ];

    // Ordre interne correspondant aux unités de Fourmizzz
    const UNITES = {
      VIE:   [8, 10, 13, 16, 20, 30, 40, 10, 12, 27, 35, 50, 50, 55],
      ATT:   [3, 5, 7, 10, 15, 1, 1, 30, 35, 24, 55, 80, 50, 55],
      DEF:   [2, 4, 6, 9, 14, 25, 35, 15, 18, 23, 1, 1, 50, 55],
      COUT:  [16, 20, 26, 30, 36, 70, 100, 30, 34, 44, 100, 150, 80, 90]
    };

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

    function lireNiveauxPage(url) {
      return fetch(location.origin + url, { credentials: 'same-origin' })
        .then((r) => r.text())
        .then((html) => {
          const doc = new DOMParser().parseFromString(html, 'text/html');
          return Array.from(doc.querySelectorAll('.ligneAmelioration')).map((el) => {
            const n = el.querySelector('.niveau_amelioration');
            const m = n && n.textContent.match(/(\d+)/);
            return m ? parseInt(m[1], 10) : 0;
          });
        });
    }

    async function lireNiveauxJeu() {
      const cle = 'bao_export_armee_niveaux_v1';
      try {
        const c = JSON.parse(localStorage.getItem(cle) || 'null');
        if (c && Date.now() - c.t < 600000 && Array.isArray(c.constr) && Array.isArray(c.rech)) {
          return c;
        }
      } catch (_) {}

      try {
        const [constr, rech] = await Promise.all([
          lireNiveauxPage('/construction.php'),
          lireNiveauxPage('/laboratoire.php')
        ]);
        const data = { t: Date.now(), constr, rech };
        try { localStorage.setItem(cle, JSON.stringify(data)); } catch (_) {}
        return data;
      } catch (_) {
        return { t: Date.now(), constr: [], rech: [] };
      }
    }

    function trouverTableArmee() {
      const tables = Array.from(document.querySelectorAll('table.simulateur'));
      return tables.find((t) => /Garnison/i.test(t.textContent)) || tables[0] || null;
    }

    // Répartit les cellules d'une ligne dans les 3 lieux grâce aux colspan (3 colonnes par lieu)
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

    // Extrait les lieux et leurs niveaux depuis l'en-tête (ex: <span title="Dôme : niveau 34 ">Dôme  (34)</span>)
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
      const ok = () => { if (typeof onDone === 'function') onDone(); };
      const secours = () => {
        const ta = document.createElement('textarea');
        ta.value = texte; ta.style.position = 'fixed'; ta.style.opacity = '0';
        document.body.appendChild(ta); ta.select();
        try { document.execCommand('copy'); ok(); } catch (_) {}
        ta.remove();
      };
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(texte).then(ok, secours);
      } else {
        secours();
      }
    }

    function construireUi() {
      const table = trouverTableArmee();
      if (!table) return;

      const premiereCellule = table.querySelector('tr td[colspan]') || table.querySelector('tr td');
      if (!premiereCellule) return;

      premiereCellule.style.position = 'relative';

      const racine = document.createElement('div');
      racine.style.cssText = 'position:absolute;top:' + DECALAGE_BOUTON + 'px;right:0;z-index:99999;';

      const ouvrir = document.createElement('button');
      ouvrir.type = 'button';
      ouvrir.textContent = 'Exporter armée';
      /* aucun style : même bouton natif que « Replacer l'armée » */

      const panneau = document.createElement('div');
      panneau.style.cssText =
        'display:none;position:absolute;right:0;top:100%;margin-top:2px;font:11px Arial,sans-serif;color:#222;background:#fff;border:1px solid #888;padding:8px;width:340px;max-width:90vw;box-shadow:0 2px 8px rgba(0,0,0,.3);text-align:left;font-weight:normal;';

      const zone = document.createElement('textarea');
      zone.readOnly = true;
      zone.style.cssText = 'width:100%;height:220px;box-sizing:border-box;font:11px monospace;';

      const btnCopier = document.createElement('button');
      btnCopier.type = 'button';
      btnCopier.textContent = 'Copier';
      btnCopier.style.cssText = 'margin-top:6px;padding:4px 10px;cursor:pointer;';

      const maj = async () => {
        const data = await extraire();
        if (!data) {
          zone.value = "Tableau de l'armée introuvable sur cette page.";
          return;
        }
        zone.value = enTexte(data);
      };

      btnCopier.addEventListener('click', () => {
        copier(zone.value, () => {
          panneau.style.display = 'none';
        });
      });

      ouvrir.addEventListener('click', () => {
        const visible = panneau.style.display !== 'none';
        panneau.style.display = visible ? 'none' : 'block';
        if (!visible) {
          zone.value = 'Calcul en cours...';
          maj();
        }
      });

      panneau.append(zone, btnCopier);
      racine.append(ouvrir, panneau);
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
   MODULE 8/8 · MENU — Icône « Outils » dans le bandeau
   Ouvre un panneau (thème Fourmizzz) : activer/désactiver chaque module,
   voir la version chargée, vérifier la dernière version sur GitHub et
   forcer la mise à jour par le Loader.
   Réglages : liste MODULES (en haut du script), URL_SCRIPT ci-dessous.
   ══════════════════════════════════════════════════════════════════════ */
lancer('MENU', function () {
  'use strict';
  if (window.top !== window.self) return;

  const VERSION = '1.3.4';   // à garder identique à @version (sert quand le script tourne sans Loader)
  const DATE_VERSION = '';   // optionnel : ex. '2026-12-12' ; si vide, utilise la date du cache/commit GitHub
  const URL_SCRIPT = 'https://raw.githubusercontent.com/Chutjetedis/Darkfourmis/main/boite-outils.js';
  const URL_API_COMMITS = 'https://api.github.com/repos/Chutjetedis/Darkfourmis/commits/main';
  const CLE_CACHE_LOADER = 'fz_loader_boite:boite-outils.js';   // cache du Loader « Boîte à outils »
  const VALIDITE_LOADER = 2 * 60 * 1000;

  /* ---------- Versions & dates ---------- */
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
    } catch (_) { /* repli sur raw.githubusercontent.com */ }
    const sep = URL_SCRIPT.includes('?') ? '&' : '?';
    const r = await fetch(URL_SCRIPT + sep + antiCache, { cache: 'no-store' });
    if (!r.ok) throw new Error('HTTP ' + r.status);
    const source = await r.text();
    const v = versionDe(source);
    if (!v) throw new Error('version introuvable dans le fichier');
    return { version: v, date: dateDeSource(source) || dateCommit, source };
  }
  async function versionDistante() {
    const info = await telechargerInfoDistante();
    return info.version;
  }

  /* ---------- Icône dans le bandeau ---------- */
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

    // Sur mobile, #menu_horizontal a une largeur calculée (6 items : 5 * 18% + 10% = 100%).
    // Ajouter un 7e <li> fait passer la somme à 118% et renvoie le 7e item à la ligne !
    // On ajuste donc dynamiquement les largeurs si le total dépasse la largeur de #menu_horizontal.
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
      // Le premier item (#liBoutonRessource) est étroit (ex: 10%), les autres se partagent le reste équitablement
      const premier = lis[0];
      const autres = lis.slice(1);
      const wPremier = premier ? premier.getBoundingClientRect().width : 0;
      const pctPremier = premier && wPremier > 0 && wPremier < ulW * 0.15 ? (wPremier / ulW) * 100 : (100 / lis.length);
      const pctAutre = (100 - pctPremier) / autres.length;
      if (premier) premier.style.setProperty('width', pctPremier.toFixed(3) + '%', 'important');
      autres.forEach((el) => el.style.setProperty('width', pctAutre.toFixed(3) + '%', 'important'));
    }
  }

  /* ---------- Panneau (thème Fourmizzz, isolé dans un Shadow DOM) ---------- */
  const CSS = `
    :host { all: initial; }
    * { box-sizing: border-box; }
    [hidden] { display: none !important; }
    .fond { position: fixed; inset: 0; z-index: 2147483645; background: rgba(0,0,0,.35); }
    .panneau {
      position: fixed; top: 4vh; left: 0; right: 0; margin: 0 auto; width: 92vw; max-width: 520px; max-height: 88vh;
      z-index: 2147483646; display: flex; flex-direction: column; overflow: hidden;
      background: radial-gradient(ellipse at top, #ead4a0, transparent 80%), linear-gradient(145deg, #dfc28a, #bc9455);
      color: #38240e; border: 2px solid #88602c; border-radius: 16px; box-shadow: 0 8px 24px rgba(0,0,0,.45);
      font: 15px Arial, sans-serif; text-align: left;
    }
    .entete { position: relative; display: flex; align-items: center; justify-content: center; flex-shrink: 0; padding: 10px 85px; }
    .titre {
      background: linear-gradient(180deg, #f4d58b, #d6a54b 48%, #b78330); border: 1px solid #88602c; border-radius: 30px;
      padding: 7px 20px; min-width: 55%; font-size: 15px; font-weight: 600; text-align: center; text-transform: uppercase;
      box-shadow: inset 0 1px 2px #ffffff90, inset 0 -1px 3px #00000015, 0 3px 5px #67491d50;
    }
    .bouton {
      background: linear-gradient(180deg, #f5d99b, #c99b4e); color: #38240e; border: 1px solid #88602c; border-radius: 8px;
      padding: 7px 12px; font: 600 13px Arial, sans-serif; cursor: pointer;
      box-shadow: inset 0 1px 2px #ffffff90, inset 0 -1px 3px #00000015, 0 3px 5px #67491d50;
    }
    .bouton:active { transform: translateY(1px); }
    .bouton[disabled] { opacity: .6; }
    .fermer { position: absolute; right: 10px; }
    .corps { overflow: auto; min-height: 0; padding: 10px; }
    .bloc { padding: 10px; margin: 0 0 10px; border-radius: 10px; background: #d3ac65; border-left: 4px solid #69a849; line-height: 1.6; }
    .module {
      display: flex; align-items: center; gap: 10px; padding: 8px 10px; margin: 6px 0; border-radius: 10px;
      background: linear-gradient(150deg, #f3dba3, #d3ac65); border: 1px solid #b89a5e; box-shadow: inset 0 1px 2px #ffffff90;
    }
    .icone { flex: none; width: 34px; text-align: center; font-size: 26px; line-height: 1; }
    .texte { flex: 1; min-width: 0; }
    .texte b { display: block; }
    .texte small { color: #725d34; }
    .interrupteur {
      -webkit-appearance: none; appearance: none; position: relative; flex: none; width: 46px; height: 26px; margin: 0;
      border-radius: 13px; border: 1px solid #88602c; cursor: pointer;
      background: linear-gradient(180deg, #e5d0a6, #c9b083, #ad9366);
    }
    .interrupteur::after {
      content: ""; position: absolute; top: 2px; left: 2px; width: 20px; height: 20px; border-radius: 50%;
      background: #fff4d9; border: 1px solid #88602c; transition: left .15s;
    }
    .interrupteur:checked { background: linear-gradient(180deg, #a5d17c, #69a849 48%, #488333); }
    .interrupteur:checked::after { left: 22px; }
    .actions { display: flex; flex-wrap: wrap; justify-content: center; gap: 8px; margin: 8px 0 2px; }
    .statut, .note { color: #725d34; font-size: 13px; }
    .note { margin: 8px 0; }
    .alerte { color: #a32d46; }
  `;
  const HTML = `
    <div class="fond" id="fond"></div>
    <section class="panneau">
      <div class="entete"><strong class="titre">Boîte à outils</strong><button type="button" class="bouton fermer" id="fermer">Fermer</button></div>
      <div class="corps">
        <div class="bloc">
          <div>Version chargée : <b id="vc"></b> <small class="statut" id="dc"></small></div>
          <div>Dernière version sur GitHub : <b id="vd">non vérifiée</b> <small class="statut" id="dd"></small></div>
          <div class="statut" id="statut"></div>
          <div class="actions">
            <button type="button" class="bouton" id="verifier">Vérifier</button>
            <button type="button" class="bouton" id="forcer">Forcer la mise à jour</button>
          </div>
        </div>
        <div id="liste"></div>
        <p class="note" id="note">Coche ou décoche un outil : le changement s'applique après rechargement de la page.</p>
        <div class="actions"><button type="button" class="bouton" id="recharger">Recharger la page</button></div>
      </div>
    </section>`;

  let hote = null, racine = null;
  const $ = (id) => racine.getElementById(id);

  function statut(texte, erreur) {
    const s = $('statut');
    s.textContent = texte || '';
    s.className = 'statut' + (erreur ? ' alerte' : '');
  }

  function construire() {
    hote = document.createElement('div');
    document.body.appendChild(hote);
    racine = hote.attachShadow({ mode: 'open' });
    racine.innerHTML = '<style>' + CSS + '</style>' + HTML;

    const liste = $('liste');
    const desactives = lireDesactives();
    for (const m of MODULES) {
      const ligne = document.createElement('label');
      ligne.className = 'module';
      const icone = document.createElement('span');
      icone.className = 'icone';
      icone.textContent = m.icone;
      const texte = document.createElement('span');
      texte.className = 'texte';
      const nom = document.createElement('b');
      nom.textContent = m.titre;
      const aide = document.createElement('small');
      aide.textContent = m.aide;
      texte.append(nom, aide);
      const coche = document.createElement('input');
      coche.type = 'checkbox';
      coche.className = 'interrupteur';
      coche.checked = !desactives[m.nom];
      coche.addEventListener('change', () => {
        const d = lireDesactives();
        if (coche.checked) delete d[m.nom]; else d[m.nom] = true;
        ecrireDesactives(d);
        const note = $('note');
        note.textContent = 'Changement enregistré : recharge la page pour l\u2019appliquer.';
        note.className = 'note alerte';
      });
      ligne.append(icone, texte, coche);
      liste.appendChild(ligne);
    }

    $('fermer').addEventListener('click', fermer);
    $('fond').addEventListener('click', fermer);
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

  // Force le Loader à retélécharger et met à jour son cache immédiatement depuis la source fraîche (SHA ou anti-cache).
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
  setInterval(ajouterBouton, 1000);   // le jeu peut redessiner le menu
});

})();
