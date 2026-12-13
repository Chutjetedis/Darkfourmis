// ==UserScript==
// @name         Fourmizzz - Boîte à outils
// @namespace    fourmizzz-boite-a-outils
// @version      1.6.0
// @author       Darkfourmis
// @description  Tous mes outils Fourmizzz en un seul script : prévisions de ressources, arrivées des attaques, barre d'outils du chat, analyseur de chasse, sujets par membre, bouton Replacer l'armée, export armée, traceur, fin de ponte et menu Outils.
// @match        *://*.fourmizzz.fr/*
// @run-at       document-end
// @noframes
// @grant        none
// ==/UserScript==

/* ════════════════════════════════════════════════════════════════════════════
   FOURMIZZZ - BOÎTE À OUTILS  (v1.6.0)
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
   MODULE 8 · TRACEUR            Mouvements, vacances/bannis et suivi d'alliance (menu Communauté).
   MODULE 9 · PONTE              Sous le bandeau : décompte à moins de 48 h, puis « Pontes finies ».
                                 Heure de fin relevée à chaque passage sur la page de la Reine.
   MODULE 10 · MENU              Icône « Outils » dans le bandeau : activer/désactiver chaque module, version,
                                 forcer la mise à jour par le Loader.

   ANCIENS SCRIPTS à désactiver dans Tampermonkey (sinon doublons) :
   Prévisions de ressources, Arrivées & lieu des attaques, Barre d'outils chat & messagerie,
   Analyseur de chasse Fourmizzz, Sujets par membre d'alliance, Mon Traceur (API).
   ════════════════════════════════════════════════════════════════════════════ */

(function () {
"use strict";

// Modules que l'on peut activer / désactiver depuis le menu « Outils » (le menu lui-même reste toujours actif).
const MODULES = [
    {nom: "PREVISIONS", icone: "📈", titre: "Prévisions", aide: "Famine, entrepôt plein, « disponible dans… »"},
    {nom: "ARRIVEES", icone: "⚔️", titre: "Arrivées", aide: "Lieu et heure d'arrivée des attaques et chasses"},
    {nom: "BARRE-OUTILS", icone: "✏️", titre: "Mise en forme des messages", aide: "Mise en forme du chat et de la messagerie"},
    {nom: "ANALYSEUR-CHASSE", icone: "🔍", titre: "Analyseur de chasse", aide: "Bouton « Analyser la chasse »"},
    {nom: "SUJETS-MEMBRES", icone: "📋", titre: "Préparation de guerre", aide: "Crée un sujet par membre sur le forum"},
    {nom: "REPLACER-ARMEE", icone: "🛡️", titre: "Replacer l'armée", aide: "Antisonde sur la page Armée"},
    {nom: "EXPORT-ARMEE", icone: "📤", titre: "Exporter armée", aide: "Export texte de l'armée"},
    {nom: "TRACEUR", icone: "🔎", titre: "Traceur", aide: "Mouvements, vacances/bannis et suivi d'alliance"},
    {nom: "PONTE", icone: "🥚", titre: "Fin de ponte", aide: "Bandeau d’alerte 48 h avant la fin des pontes"},
    {nom: "AUTO-OUVRIERES", icone: "🐜", titre: "Validation auto des ouvrières", aide: "Page Ressources : clique « Valider » à ta place"},
    {nom: "INSPECTEUR", icone: "🧰", titre: "Inspecteur de page", aide: "Copie les infos pour créer ou corriger un script"}
];
const CLE_MODULES = "fz_boite_modules";
function lireDesactives() {
    let d = null;
    try { d = JSON.parse(localStorage.getItem(CLE_MODULES)); } catch (e) {}
    if (!d || typeof d !== "object") d = {};
    if (!("AUTO-OUVRIERES" in d)) d["AUTO-OUVRIERES"] = true; // coupée par défaut
    if (!("INSPECTEUR" in d)) d["INSPECTEUR"] = true;
    return d;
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
    const DELAI_VALIDATION = 1000;
    const AUTO_VALIDER = !lireDesactives()["AUTO-OUVRIERES"]; // réglable dans « Outils »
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
        if (!AUTO_VALIDER) return;
        const cleAuto = cle("auto_ouvrieres");
        try {
            const dernier = JSON.parse(sessionStorage.getItem(cleAuto));
            if (dernier && dernier.cible === cible && Date.now() - dernier.t < 10000) return;
            sessionStorage.setItem(cleAuto, JSON.stringify({cible, t: Date.now()}));
        } catch (e) {}
        setTimeout(() => {
            remplir();
            const racine = mat.form || mat.closest("form") || mat.parentElement?.parentElement || document;
            const bouton = [...racine.querySelectorAll('input[type="submit"], input[type="button"], button, a, [onclick]')]
                .find((b) => /valider/i.test((b.value || "") + " " + b.textContent))
                || racine.querySelector('input[type="submit"], button[type="submit"]');
            if (bouton) bouton.click();
        }, DELAI_VALIDATION);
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
    new MutationObserver(() => { clearTimeout(minuteur); minuteur = setTimeout(balayer, 200); })
        .observe(document.body, {childList: true, subtree: true});
    balayer();
}); // fin MODULE 3 · BARRE-OUTILS

/* ════════════════════════════════════════════════════════════════════════════
   MODULE 4/10 · ANALYSEUR-CHASSE — Analyseur de chasse
   ════════════════════════════════════════════════════════════════════════════ */
lancer('ANALYSEUR-CHASSE', function () {
'use strict';
if (window.top !== window.self) return;

const UNITS = [
  ['Jeune Soldate Naine', 8, 3, 2, 300], ['Soldate Naine', 10, 5, 4, 450], ['Naine d’Élite', 13, 7, 6, 570],
  ['Jeune Soldate', 16, 10, 9, 740], ['Soldate', 20, 15, 14, 1000], ['Concierge', 30, 1, 25, 1410],
  ['Concierge d’Élite', 40, 1, 35, 1410], ['Artilleuse', 10, 30, 15, 1440], ['Artilleuse d’Élite', 12, 35, 18, 1520],
  ['Soldate d’Élite', 27, 24, 23, 1450], ['Tank', 35, 55, 1, 1860], ['Tank d’Élite', 50, 80, 1, 1860],
  ['Tueuse', 50, 50, 50, 2740], ['Tueuse d’Élite', 55, 55, 55, 2740]];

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
                .fz-detail.fz-succes > summary { background: var(--fz-gradient-succes); }
                .fz-echec,
                .fz-detail.fz-echec > summary { background: var(--fz-gradient-echec); }
                .fz-neutre,
                .fz-detail.fz-neutre > summary { background: var(--fz-gradient-neutre); }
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

  const panneau = el('div', 'display:none;position:fixed;left:8px;right:8px;bottom:8px;overflow:auto;z-index:99999;background:#fff8e1;color:#222;border:2px solid #88602c;border-radius:8px;padding:8px;font:13px sans-serif');
  const choix = el('select');
  [[1, '1 heure'], [6, '6 heures'], [24, '24 heures'], [72, '3 jours'], [168, '7 jours']]
    .forEach(([h, t]) => choix.add(new Option('Depuis ' + t, h)));
  const resultat = el('div');
  panneau.append(choix, resultat);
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
  const saisie = el('input', 'width:100%;height:42px;font-size:16px;box-sizing:border-box;margin:0 0 8px');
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
        const b = el('button', 'padding:10px 14px;font-size:16px;border:1px solid #88602c;border-radius:6px;background:#d3ac65;color:#222', t);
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
  const barre = el('div', 'display:flex;gap:6px;margin-bottom:22px;clear:both');
  const onglets = [['mouv', 'Mouvements'], ['statut', 'Vacances / bannis'], ['alliance', 'Alliance']].map(([id, titre]) => {
    const b = el('button', '', titre);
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
  choix.before(barre);
  function majOnglet() {
    onglets.forEach((o) => {
      o.b.style.cssText = 'flex:1;padding:9px 4px';
      o.b.className = o.id === onglet ? 'actif' : '';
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
  }
  [choix, filtreAlli, filtreType, filtreStatut, filtreHeure, selAlli, selDe, selA].forEach((f) => {
    Object.assign(f.style, { width: 'calc(50% - 4px)', height: '46px', fontSize: '16px', margin: '0 4px 10px 0', boxSizing: 'border-box' });
  });
  recherche.style.height = '42px';
  recherche.style.fontSize = '16px';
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
    const detail = el('div', 'margin-top:4px;padding:4px 8px;background:#f3dba3;border-radius:4px');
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
      if (blocs.length) resultat.append(el('h4', 'margin:14px 0 2px;background:#d3ac65;padding:4px 6px;border-radius:4px', heure(it.de) + ' → ' + toDate(it.a).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })), ...blocs);
    }
    if (bilan.size) {
      const encart = el('div', 'margin:10px 0;background:#d3ac65;border:1px solid #88602c;border-radius:6px;padding:6px 8px;line-height:1.5');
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
  const copier = el('button', 'width:100%;height:42px;font-size:16px;margin:8px 0;border:1px solid #88602c;border-radius:6px;background:#d3ac65;color:#222', 'Copier les résultats');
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
    const haut = bandeau ? Math.max(0, bandeau.getBoundingClientRect().bottom) : 0;
    Object.assign(panneau.style, { top: haut + 'px', bottom: '8px', maxHeight: 'none' });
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
        const b = el('button', 'padding:10px 14px;font-size:16px;border:1px solid #88602c;border-radius:6px;background:#d3ac65;color:#222', j.pseudo);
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

  function basculer() {
    const ouvrir = panneau.style.display === 'none';
    panneau.style.display = ouvrir ? 'block' : 'none';
    if (ouvrir) { placer(); intervalles = []; rafraichir(); }
  }
  choix.onchange = charger;

  const ICONE = '<svg viewBox="0 0 64 64" width="36" height="36" style="display:block;margin:0 auto" fill="none" stroke="#fff" stroke-linecap="round" stroke-linejoin="round"><circle cx="27" cy="27" r="23" stroke-width="4"/><path d="M45 45L59 59" stroke-width="8"/><g fill="#fff" stroke="none"><circle cx="27" cy="17" r="4.5"/><ellipse cx="27" cy="26" rx="3" ry="4.5"/><ellipse cx="27" cy="38" rx="5.5" ry="7.5"/></g><path stroke-width="2" d="M25 14L21 9L16 10M29 14L33 9L38 10M25 24L18 20L14 14M29 24L36 20L40 14M24 27L16 28L11 25M30 27L38 28L43 25M25 29L18 35L16 43M29 29L36 35L38 43"/></svg>';

  function ajouterAuMenu() {
    if (document.getElementById('entreeTraceur')) return;
    const menu = document.getElementById('menuCommunaute');
    const forum = menu && menu.querySelector('a.boutonForum');
    if (!forum) return;
    const li = forum.closest('li').cloneNode(true);
    li.id = 'entreeTraceur';
    const a = li.querySelector('a');
    a.href = '#';
    a.removeAttribute('target');
    const icone = a.querySelector('span');
    const image = 'data:image/svg+xml,' + encodeURIComponent(ICONE.replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" '));
    icone.style.setProperty('background', 'url("' + image + '") center / contain no-repeat', 'important');
    icone.style.transform = 'scale(1.25)';
    a.textContent = '';
    a.append(icone, 'Traceur');
    a.addEventListener('click', (e) => { e.preventDefault(); e.stopPropagation(); basculer(); });
    menu.append(li);
  }

  panneau.id = 'fzTraceur';
  const relief = 'box-shadow:inset 0 1px 2px #ffffff90,inset 0 -1px 3px #00000015,0 3px 5px #67491d50';
  const style = el('style');
  style.textContent = `
    #fzTraceur{background:radial-gradient(ellipse at top,#ead4a0,transparent 80%),linear-gradient(145deg,#dfc28a,#bc9455) !important;color:#38240e !important;border:2px solid #88602c !important;border-radius:16px !important;box-shadow:0 8px 24px rgba(0,0,0,.45);font-family:Arial,sans-serif !important;text-align:left}
    #fzTraceur button,#fzTraceur select{background:linear-gradient(180deg,#f5d99b,#c99b4e) !important;color:#38240e !important;border:1px solid #88602c !important;border-radius:8px !important;font-weight:600;${relief}}
    #fzTraceur button.actif{background:linear-gradient(180deg,#a5d17c,#69a849 48%,#488333) !important}
    #fzTraceur input{background:#eddbaf !important;color:#38240e !important;border:1px solid #88602c !important;border-radius:10px !important;padding:0 10px}
    #fzTraceur h4{background:linear-gradient(180deg,#f4d58b,#d6a54b 48%,#b78330) !important;border:1px solid #88602c;border-radius:10px !important;${relief}}
  `;
  document.head.append(style);
  const entete = el('div', 'position:relative;display:flex;justify-content:center;align-items:center;min-height:38px;margin-bottom:10px');
  const titre = el('strong', 'background:linear-gradient(180deg,#f4d58b,#d6a54b 48%,#b78330);border:1px solid #88602c;border-radius:30px;padding:7px 28px;font-size:15px;text-transform:uppercase;' + relief, 'Traceur');
  const fermer = el('button', 'position:absolute;left:0;padding:7px 12px;font-size:13px', 'Fermer');
  fermer.onclick = () => { panneau.style.display = 'none'; };
  entete.append(titre, fermer);
  panneau.prepend(entete);
  ajouterAuMenu();
  new MutationObserver(ajouterAuMenu).observe(document.body, { childList: true, subtree: true });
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
    if (location.pathname.toLowerCase().endsWith("/reine.php")) {
        let max = 0;
        for (const sc of document.querySelectorAll("script")) {
            for (const m of sc.textContent.matchAll(/reste\((\d+)\s*,/g)) max = Math.max(max, Number(m[1]));
        }
        if (max > 0) ecrire(Date.now() + max * 1000);
        else if (lire() > Date.now()) ecrire(Date.now()); // plus aucune ponte affichée
    }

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
            boite.style.cssText = "position:absolute;left:50%;transform:translateX(-50%);width:max-content;max-width:65vw;padding:1px 7px;font-size:10.5px;line-height:15px;font-weight:bold;text-align:center;color:#fff;border-radius:6px;z-index:9999;";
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
        const fallback = () => {
            const ta = document.createElement('textarea');
            ta.value = texte;
            ta.style.cssText = 'position:fixed;opacity:0;pointer-events:none';
            document.body.appendChild(ta);
            ta.select();
            let ok = false;
            try {
                ok = document.execCommand('copy');
            } catch (e) {}
            ta.remove();
            return ok;
        };

        if (navigator.clipboard && navigator.clipboard.writeText) {
            try {
                await navigator.clipboard.writeText(texte);
                return true;
            } catch (e) {
                return fallback();
            }
        }
        return fallback();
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
        cibleActive = null;
        boutonInspecter.textContent = activer ? '🎯 Cible' : '🔍 HTML';
        boutonInspecter.style.background = activer ? '#ffeb3b' : '#fff';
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
            if (!modeSelectionHtml || estInspecteur(e.target)) return;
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

            const estTactile = window.matchMedia?.('(pointer: coarse)').matches;
            if (estTactile) {
                surlignerCible(e.target);
                return;
            }

            cibleActive = e.target;
            await copierCibleActive();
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
        'background:#dfc28a',
        'border:2px solid #88602c',
        'border-radius:8px',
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

    function creerBouton(texte, onClick, bg = '#fff', titre = '') {
        const b = document.createElement('button');
        b.type = 'button';
        b.dataset.fzInspecteur = '1';
        b.textContent = texte;
        if (titre) b.title = titre;
        b.style.cssText = [
            'padding:6px 8px',
            `background:${bg}`,
            'color:#111',
            'border:1px solid #111',
            'border-radius:6px',
            'cursor:pointer',
            'font-weight:600'
        ].join(';');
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
   MODULE 10/10 · MENU — Icône « Outils » dans le bandeau
   ══════════════════════════════════════════════════════════════════════ */
lancer('MENU', function () {
  'use strict';
  if (window.top !== window.self) return;

  const VERSION = '1.6.0';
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
    .bloc { padding: 6px 10px; font-size: 13px; line-height: 1.4; }
    .bloc .actions { margin: 4px 0 0; }
    .bloc .bouton { padding: 4px 10px; font-size: 12px; }
    h4 { margin: 10px 0 4px; font-size: 13px; text-transform: uppercase; color: #725d34; }
    .module { padding: 5px 8px; margin: 4px 0; }
    .icone { width: 26px; font-size: 19px; }
    .texte { font-size: 13px; }
  `;
  const HTML = `
    <div class="fond" id="fond"></div>
    <section class="panneau">
      <div class="entete"><small style="position:absolute;left:10px;max-width:70px;font-size:10px;line-height:1.2;font-style:italic;color:#725d34">by Darkfourmis</small><strong class="titre">Boîte à outils</strong><button type="button" class="bouton fermer" id="fermer">Fermer</button></div>
      <div class="corps">
        <div class="bloc">
          <div>Version <b id="vc"></b> <small class="statut" id="dc"></small> · GitHub <b id="vd">?</b> <small class="statut" id="dd"></small></div>
          <div class="statut" id="statut"></div>
          <div class="actions">
            <button type="button" class="bouton" id="verifier">Vérifier</button>
            <button type="button" class="bouton" id="forcer">Mettre à jour</button>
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
    const GROUPES = [
      ['⚔️ Combat', ['ARRIVEES', 'ANALYSEUR-CHASSE', 'REPLACER-ARMEE', 'EXPORT-ARMEE', 'TRACEUR']],
      ['📈 Gestion', ['PREVISIONS', 'PONTE', 'AUTO-OUVRIERES']],
      ['💬 Alliance et messages', ['BARRE-OUTILS', 'SUJETS-MEMBRES']],
      ['🧰 Avancé', ['INSPECTEUR']]
    ];
    const boites = {};
    for (const [titre, noms] of GROUPES) {
      const groupe = document.createElement('div');
      const entete = document.createElement('h4');
      entete.textContent = titre;
      groupe.appendChild(entete);
      liste.appendChild(groupe);
      noms.forEach((n) => { boites[n] = groupe; });
    }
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
        d[m.nom] = !coche.checked;
        ecrireDesactives(d);
        const note = $('note');
        note.textContent = 'Changement enregistré : recharge la page pour l\u2019appliquer.';
        note.className = 'note alerte';
      });
      ligne.append(icone, texte, coche);
      (boites[m.nom] || liste).appendChild(ligne);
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
  setInterval(ajouterBouton, 1000);
});

})();
