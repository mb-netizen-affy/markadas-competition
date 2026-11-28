"use client";

import { useMemo, useState } from "react";
import { useCategorie } from "@/lib/useCategorie";
import { fmt, lettre } from "@/lib/competition";
import type { Danseur } from "@/lib/supabase";
import Entete, { Etat } from "@/components/Entete";

export default function VuePointeur({ slug }: { slug: string }) {
  const { categorie, danseurs, chargement, erreur, modifier } = useCategorie(slug);
  const [recherche, setRecherche] = useState("");
  const [filtre, setFiltre] = useState<"tous" | "absents" | "presents">("tous");

  const stats = useMemo(() => ({
    // Tout le monde est absent par défaut : on ne compte que les présents
    presents: danseurs.filter((d) => d.present === true).length,
    absents: danseurs.filter((d) => d.present !== true).length,
  }), [danseurs]);

  const liste = useMemo(() => {
    const q = recherche.trim().toLowerCase();
    return danseurs.filter((d) => {
      if (filtre === "absents" && d.present === true) return false;
      if (filtre === "presents" && d.present !== true) return false;
      return !q || fmt(d.dossard).includes(q) || d.nom.toLowerCase().includes(q) || d.prenom.toLowerCase().includes(q);
    });
  }, [danseurs, recherche, filtre]);

  if (chargement) return <Etat texte="Chargement…" />;
  if (erreur || !categorie) return <Etat texte={erreur ?? "Erreur"} erreur />;

  // Absent par défaut ; un clic sur Présent / Absent change l'état
  const pointer = (d: Danseur, v: boolean) => {
    if ((d.present === true) !== v) modifier(d, { present: v });
  };

  return (
    <main className="min-h-screen">
      <Entete titre={categorie.nom} sousTitre={`Pointage · Piste ${lettre(categorie.jury)} · ${danseurs.length} inscrits`}>
        {/* Les compteurs servent aussi de filtre : toucher « Absents » = voir qui reste à pointer */}
        <div className="grid grid-cols-2 gap-2 text-center">
          <Stat
            valeur={stats.presents} label="Présents" couleur="text-ok"
            actif={filtre === "presents"} onClic={() => setFiltre(filtre === "presents" ? "tous" : "presents")}
          />
          <Stat
            valeur={stats.absents} label="Absents" couleur="text-mk-rouge"
            actif={filtre === "absents"} onClic={() => setFiltre(filtre === "absents" ? "tous" : "absents")}
          />
        </div>
        {filtre !== "tous" && (
          <button onClick={() => setFiltre("tous")} className="mk-lien w-full text-center text-xs font-bold uppercase">
            Filtre : {filtre === "absents" ? "absents seulement" : "présents seulement"} · tout afficher ✕
          </button>
        )}
        <input
          type="search"
          value={recherche}
          onChange={(e) => setRecherche(e.target.value)}
          placeholder="Rechercher un dossard ou un nom…"
          className="mk-input"
        />
      </Entete>

      <ul className="mx-auto max-w-5xl space-y-2 p-3">
        {liste.map((d) => (
          <li
            key={d.id}
            className={`flex items-center gap-3 rounded-lg border-l-4 bg-mk-carte p-3 ${
              d.present === true ? "border-ok" : "border-mk-ligne"
            }`}
          >
            <span className="w-12 text-center text-2xl font-extrabold tabular-nums">{fmt(d.dossard)}</span>
            <div className="min-w-0 flex-1">
              <div className="truncate font-bold uppercase">{d.nom}</div>
              <div className="truncate text-sm text-mk-gris">{d.prenom}</div>
            </div>
            <button
              onClick={() => pointer(d, true)}
              className={`mk-btn px-3 py-3 text-xs ${d.present === true ? "bg-ok text-white" : "mk-btn-sombre"}`}
            >
              Présent
            </button>
            <button
              onClick={() => pointer(d, false)}
              className={`mk-btn px-3 py-3 text-xs ${d.present !== true ? "mk-btn-rouge" : "mk-btn-sombre"}`}
            >
              Absent
            </button>
          </li>
        ))}
        {liste.length === 0 && (
          <p className="p-4 text-center text-mk-gris">
            {filtre === "absents" && !recherche ? "✅ Tout le monde est pointé présent" : "Aucun résultat"}
          </p>
        )}
      </ul>
    </main>
  );
}

function Stat({
  valeur, label, couleur, actif, onClic,
}: { valeur: number; label: string; couleur: string; actif: boolean; onClic: () => void }) {
  return (
    <button
      onClick={onClic}
      aria-pressed={actif}
      className={`rounded-md border-2 py-2 transition active:scale-[0.98] ${
        actif ? "border-mk-texte bg-mk-ligne" : "border-transparent bg-mk-carte2"
      }`}
    >
      <div className={`text-2xl font-extrabold ${couleur}`}>{valeur}</div>
      <div className="text-[11px] font-bold uppercase tracking-wider text-mk-gris">
        {label} {actif ? "· filtré" : ""}
      </div>
    </button>
  );
}