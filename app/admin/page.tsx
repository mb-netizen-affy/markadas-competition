"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { supabase, REGLAGES_DEFAUT, type Categorie, type Reglages } from "@/lib/supabase";
import Entete from "@/components/Entete";
import ImportExcel from "@/components/admin/ImportExcel";
import GestionCategories from "@/components/admin/GestionCategories";
import Liens from "@/components/admin/Liens";
import ReglagesPassages from "@/components/admin/ReglagesPassages";
import SecretariatGeneral from "@/components/admin/SecretariatGeneral";
import GestionDanseurs from "@/components/admin/GestionDanseurs";
import Connexion from "@/components/admin/Connexion";
import { regrouper } from "@/lib/tempsReel";
import type { Session } from "@supabase/supabase-js";

type Onglet = "categories" | "danseurs" | "import" | "liens" | "secretariat";

// L'admin est protégé : il faut se connecter (compte Supabase) pour y accéder
export default function AdminPage() {
  const [session, setSession] = useState<Session | null | undefined>(undefined);
  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSession(data.session));
    const { data } = supabase.auth.onAuthStateChange((_e, s) => setSession(s));
    return () => data.subscription.unsubscribe();
  }, []);

  if (session === undefined)
    return <p className="flex min-h-screen items-center justify-center text-mk-gris">Chargement…</p>;
  if (!session) return <Connexion />;
  return <Administration />;
}

function Administration() {
  const [categories, setCategories] = useState<Categorie[]>([]);
  const [compteurs, setCompteurs] = useState<Record<string, number>>({});
  const [presents, setPresents] = useState<Record<string, number>>({});
  const [reglages, setReglages] = useState<Reglages>(REGLAGES_DEFAUT);
  const [onglet, setOnglet] = useState<Onglet>("categories");

  const charger = useCallback(async () => {
    const { data } = await supabase.from("categories").select("*").order("ordre");
    if (!data) return;
    setCategories(data);
    const { data: reg } = await supabase.from("reglages").select("*").eq("id", 1).maybeSingle();
    if (reg) setReglages(reg);
    // Nombre de danseurs par catégorie
    const res = await Promise.all(
      data.map((c) =>
        supabase.from("danseurs").select("*", { count: "exact", head: true }).eq("categorie_id", c.id)
      )
    );
    setCompteurs(Object.fromEntries(data.map((c, i) => [c.id, res[i].count ?? 0])));
    // Nombre de présents par catégorie (pour le calcul automatique)
    const resP = await Promise.all(
      data.map((c) =>
        supabase.from("danseurs").select("*", { count: "exact", head: true })
          .eq("categorie_id", c.id).eq("present", true)
      )
    );
    setPresents(Object.fromEntries(data.map((c, i) => [c.id, resP[i].count ?? 0])));
  }, []);

  // Chargement, puis mise à jour en direct : étapes des catégories (jury), présences (pointeurs)…
  // Rechargement au plus toutes les 3 s pour ne pas surcharger pendant la compétition
  useEffect(() => {
    const rechargerBientot = regrouper(charger, 3000);
    const channel = supabase
      .channel(`admin-${Math.random().toString(36).slice(2)}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "categories" }, rechargerBientot)
      .on("postgres_changes", { event: "*", schema: "public", table: "danseurs" }, rechargerBientot)
      .on("postgres_changes", { event: "*", schema: "public", table: "reglages" }, rechargerBientot)
      .subscribe();
    const premierChargement = setTimeout(charger, 0);
    return () => {
      clearTimeout(premierChargement);
      supabase.removeChannel(channel);
    };
  }, [charger]);

  async function remiseAZero() {
    if (!confirm(
      "Remettre la compétition à zéro ?\n\n" +
      "Tous les danseurs repassent absents ; les passages figés, les sélections et les validations du jury seront effacés. " +
      "La liste des danseurs est conservée."
    )) return;
    const { error } = await supabase
      .from("danseurs")
      .update({ present: false, qualif_t1: false, qualif_rep: false, or_finale: false, passage: null })
      .not("id", "is", null);
    const { error: e2 } = await supabase
      .from("categories")
      .update({ demarree: false, demi_terminee: false, finale_terminee: false })
      .not("id", "is", null);
    alert(error || e2 ? "Erreur : " + (error ?? e2)!.message : "✅ Compétition remise à zéro");
    charger();
  }

  const total = Object.values(compteurs).reduce((a, b) => a + b, 0);
  const onglets: { id: Onglet; label: string }[] = [
    { id: "categories", label: "Catégories" },
    { id: "danseurs", label: "Danseurs" },
    { id: "import", label: "Import" },
    { id: "liens", label: "Liens" },
    { id: "secretariat", label: "Secrétariat" },
  ];

  return (
    <main className="min-h-screen">
      <Entete
        titre="Administration"
        sousTitre={`${categories.length} catégories · ${total} danseurs inscrits`}
        droite={
          // Sur téléphone, les boutons n'affichent que leur icône pour laisser la place au titre
          <div className="flex shrink-0 gap-1.5 sm:gap-2">
            <Link href="/" className="mk-btn mk-btn-contour px-2.5 py-1.5 text-xs sm:px-3" aria-label="Accueil" title="Accueil">
              <span aria-hidden>⌂</span>
              <span className="hidden sm:inline">&nbsp;Accueil</span>
            </Link>
            <button
              onClick={() => supabase.auth.signOut()}
              className="mk-btn mk-btn-sombre border border-mk-ligne px-2.5 py-1.5 text-xs sm:px-3"
              aria-label="Déconnexion"
              title="Déconnexion"
            >
              <svg className="h-3.5 w-3.5 sm:hidden" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
                <path d="M16 17l5-5-5-5" />
                <path d="M21 12H9" />
              </svg>
              <span className="hidden sm:inline">Déconnexion</span>
            </button>
          </div>
        }
      >
        <nav className="grid grid-cols-3 gap-2 sm:grid-cols-5">
          {onglets.map((o) => (
            <button
              key={o.id}
              onClick={() => setOnglet(o.id)}
              className={`mk-onglet ${onglet === o.id ? "mk-onglet-actif" : ""}`}
            >
              {o.label}
            </button>
          ))}
        </nav>
      </Entete>

      <div className="mx-auto max-w-5xl space-y-3 p-3">
        {onglet === "categories" && (
          <>
            <ReglagesPassages reglages={reglages} categories={categories} inscrits={compteurs} presents={presents} onChange={charger} />
            <GestionCategories categories={categories} compteurs={compteurs} onChange={charger} />
            <div className="space-y-2 rounded-lg border border-mk-rouge/50 bg-mk-rouge/10 p-4">
              <p className="mk-titre text-mk-rouge">Zone sensible</p>
              <p className="text-sm text-mk-gris">
                Efface les présences et les sélections (après les tests, ou avant le jour J).
              </p>
              <button onClick={remiseAZero} className="mk-btn mk-btn-rouge">
                Remettre la compétition à zéro
              </button>
            </div>
          </>
        )}
        {onglet === "danseurs" && <GestionDanseurs categories={categories} onChange={charger} />}
        {onglet === "import" && <ImportExcel categories={categories} onImport={charger} />}
        {onglet === "liens" && <Liens categories={categories} />}
        {onglet === "secretariat" && <SecretariatGeneral categories={categories} />}
      </div>
    </main>
  );
}