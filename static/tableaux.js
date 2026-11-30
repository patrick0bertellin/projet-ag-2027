/*
 * Recherche, filtres et tri des tableaux – Projet AG 2027 (CDOS 78)
 *
 * Tri : ajouter la classe « triable » à un <table> ; un clic sur un en-tête trie la colonne
 *   (croissant puis décroissant). Exclure une colonne : <th data-tri="non">.
 *   Valeur de tri différente du texte affiché : <td data-tri="...">.
 * Filtres : un <form class="barre-filtres" data-cible="sélecteur CSS des tableaux"> contenant
 *   - <input type="search" data-recherche> : recherche plein texte (sans accents ni majuscules) ;
 *   - <select data-colonne="N"> : garde les lignes dont la colonne N (0 = première) vaut l'option
 *     (comparée à data-valeur de la cellule si présent, sinon à son texte) ;
 *   - <select data-filtre-section> : garde les blocs [data-section] dont la valeur correspond ;
 *   - <span data-compteur> : nombre de lignes affichées ; <... data-aucun hidden> : message si aucune.
 * Un bloc [data-section] dont le tableau n'a plus de ligne visible est masqué.
 */
(function () {
  "use strict";

  const normaliser = (texte) =>
    (texte || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/\s+/g, " ").trim();

  const valeurFiltre = (td) => (td ? (td.dataset.valeur !== undefined ? td.dataset.valeur : td.textContent) : "");
  const valeurTri = (td) => (td ? (td.dataset.tri !== undefined ? td.dataset.tri : td.textContent) : "").trim();

  const enNombre = (texte) => {
    const t = texte.replace(/[\s  €%]/g, "").replace(",", ".");
    return t !== "" && !isNaN(t) ? Number(t) : null;
  };

  function rezebrer(table) {
    let rang = 0;
    table.querySelectorAll("tbody tr").forEach((tr) => {
      if (!tr.hidden) {
        tr.classList.toggle("zebre", rang % 2 === 1);
        rang += 1;
      }
    });
  }

  function trier(table, index, th) {
    const sens = th.getAttribute("aria-sort") === "ascending" ? "descending" : "ascending";
    table.querySelectorAll("thead th").forEach((autre) => autre.removeAttribute("aria-sort"));
    th.setAttribute("aria-sort", sens);
    const facteur = sens === "ascending" ? 1 : -1;
    const tbody = table.tBodies[0];
    const lignes = Array.from(tbody.rows);
    lignes.sort((a, b) => {
      const va = valeurTri(a.cells[index]);
      const vb = valeurTri(b.cells[index]);
      if (va === "" && vb !== "") return 1; // les cases vides toujours en bas
      if (vb === "" && va !== "") return -1;
      const na = enNombre(va);
      const nb = enNombre(vb);
      if (na !== null && nb !== null) return (na - nb) * facteur;
      return va.localeCompare(vb, "fr", { sensitivity: "base", numeric: true }) * facteur;
    });
    lignes.forEach((tr) => tbody.appendChild(tr));
    rezebrer(table);
  }

  function initialiserTri(table) {
    table.querySelectorAll("thead th").forEach((th, index) => {
      if (th.dataset.tri === "non") return;
      th.classList.add("triable");
      th.tabIndex = 0;
      th.title = "Cliquer pour trier";
      th.addEventListener("click", () => trier(table, index, th));
      th.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          trier(table, index, th);
        }
      });
    });
    rezebrer(table);
  }

  function initialiserBarre(barre) {
    const tables = Array.from(document.querySelectorAll(barre.dataset.cible || "table"));
    const recherche = barre.querySelector("[data-recherche]");
    const filtresColonnes = Array.from(barre.querySelectorAll("select[data-colonne]"));
    const filtreSection = barre.querySelector("[data-filtre-section]");
    const compteur = barre.querySelector("[data-compteur]");
    const messageVide = document.querySelector("[data-aucun]");

    function appliquer() {
      const requete = normaliser(recherche ? recherche.value : "");
      const section = filtreSection ? filtreSection.value : "";
      let total = 0;
      tables.forEach((table) => {
        const bloc = table.closest("[data-section]");
        const sectionRetenue = !section || (bloc && bloc.dataset.section === section);
        let visibles = 0;
        table.querySelectorAll("tbody tr").forEach((tr) => {
          let garder = sectionRetenue && (!requete || normaliser(tr.textContent).includes(requete));
          filtresColonnes.forEach((select) => {
            if (garder && select.value) {
              garder = normaliser(valeurFiltre(tr.cells[Number(select.dataset.colonne)])) === normaliser(select.value);
            }
          });
          tr.hidden = !garder;
          if (garder) visibles += 1;
        });
        if (bloc) bloc.hidden = visibles === 0;
        rezebrer(table);
        total += visibles;
      });
      if (compteur) compteur.textContent = total + (total > 1 ? " résultats" : " résultat");
      if (messageVide) messageVide.hidden = total !== 0;
    }

    barre.addEventListener("submit", (e) => e.preventDefault());
    barre.addEventListener("input", appliquer);
    barre.addEventListener("change", appliquer);
    barre.addEventListener("reset", () => setTimeout(appliquer, 0));
    appliquer();
  }

  document.addEventListener("DOMContentLoaded", () => {
    document.querySelectorAll("table.triable").forEach(initialiserTri);
    document.querySelectorAll("form.barre-filtres").forEach(initialiserBarre);
  });
})();
