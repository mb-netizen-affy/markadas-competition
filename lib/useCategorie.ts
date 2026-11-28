"use client";

import { useEffect, useState } from "react";
import { supabase, REGLAGES_DEFAUT, type Categorie, type Danseur, type Reglages } from "./supabase";
import { actifs, nbPassages, repartir } from "./competition";
import { appliquerChangement } from "./tempsReel";

export function useCategorie(slug: string) {
  const [categorie, setCategorie] = useState<Categorie | null>(null);
  const [danseurs, setDanseurs] = useState<Danseur[]>([]);
  const [reglages, setReglages] = useState<Reglages>(REGLAGES_DEFAUT);
  const [chargement, setChargement] = useState(true);
  const [erreur, setErreur] = useState<string | null>(null);

  useEffect(() => {
    let annule = false;
    let channel: ReturnType<typeof supabase.channel> | null = null;
    let dejaConnecte = false;

    async function charger() {
      const { data: cat, error } = await supabase
        .from("categories").select("*").eq("slug", slug).single();
      if (annule) return;
      if (error || !cat) {
        setErreur("Catégorie introuvable");
        setChargement(false);
        return;
      }
      setCategorie(cat);

      const { data: reg } = await supabase.from("reglages").select("*").eq("id", 1).maybeSingle();
      if (!annule && reg) setReglages(reg);

      const chargerDanseurs = async () => {
        const { data } = await supabase
          .from("danseurs").select("*")
          .eq("categorie_id", cat.id).order("dossard");
        if (!annule && data) setDanseurs(data);
      };
      await chargerDanseurs();
      if (annule) return;
      setChargement(false);

      channel = supabase
        .channel(`cat-${slug}-${Math.random().toString(36).slice(2)}`)
        // Danseurs : présences, sélections du jury, ajouts, suppressions, changements de catégorie.
        // Pas de filtre par catégorie : Supabase ne filtre pas les suppressions, et un danseur
        // déplacé dans une autre catégorie doit aussi disparaître de l'ancienne.
        .on(
          "postgres_changes",
          { event: "*", schema: "public", table: "danseurs" },
          (payload) =>
            setDanseurs((prev) => appliquerChangement(prev, payload, (d) => d.categorie_id === cat.id))
        )
        // Catégorie modifiée dans l'admin
        .on(
          "postgres_changes",
          { event: "UPDATE", schema: "public", table: "categories", filter: `id=eq.${cat.id}` },
          (payload) => setCategorie(payload.new as Categorie)
        )
        // Réglages des passages modifiés dans l'admin
        .on(
          "postgres_changes",
          { event: "*", schema: "public", table: "reglages" },
          (payload) => {
            if (payload.new && "lignes" in payload.new) setReglages(payload.new as Reglages);
          }
        )
        .subscribe((status) => {
          if (status !== "SUBSCRIBED") return;
          // Après une coupure réseau : on recharge tout pour rattraper ce qui a changé entre-temps
          if (dejaConnecte) {
            chargerDanseurs();
            supabase.from("categories").select("*").eq("id", cat.id).single()
              .then(({ data }) => { if (!annule && data) setCategorie(data); });
          }
          dejaConnecte = true;
        });
    }

    charger();
    return () => {
      annule = true;
      if (channel) supabase.removeChannel(channel);
    };
  }, [slug]);

  // Modifie un danseur (affichage immédiat, puis enregistrement)
  async function modifier(d: Danseur, changements: Partial<Danseur>) {
    setDanseurs((prev) => prev.map((x) => (x.id === d.id ? { ...x, ...changements } : x)));
    const { error } = await supabase.from("danseurs").update(changements).eq("id", d.id);
    if (error) {
      setDanseurs((prev) => prev.map((x) => (x.id === d.id ? d : x)));
      alert("Erreur d'enregistrement, vérifie le réseau et réessaie.");
    }
  }

  // Modifie la catégorie (ex. demi-finale / finale terminée) : affichage immédiat, puis enregistrement
  async function modifierCategorie(changements: Partial<Categorie>) {
    if (!categorie) return;
    const avant = categorie;
    setCategorie({ ...categorie, ...changements });
    const { error } = await supabase.from("categories").update(changements).eq("id", categorie.id);
    if (error) {
      setCategorie(avant);
      alert("Erreur d'enregistrement, vérifie le réseau et réessaie.");
    }
  }

  // Démarre la catégorie : fige la composition des passages du 1er tour
  async function demarrer() {
    if (!categorie) return false;
    const presents = actifs(danseurs);
    const passages = repartir(presents, nbPassages(presents.length, reglages, categorie.nb_passages));
    for (let i = 0; i < passages.length; i++) {
      const ids = passages[i].map((d) => d.id);
      if (!ids.length) continue;
      const { error } = await supabase.from("danseurs").update({ passage: i + 1 }).in("id", ids);
      if (error) {
        alert("Erreur : " + error.message);
        return false;
      }
    }
    const { error } = await supabase.from("categories").update({ demarree: true }).eq("id", categorie.id);
    if (error) {
      alert("Erreur : " + error.message);
      return false;
    }
    setCategorie({ ...categorie, demarree: true });
    return true;
  }

  return { categorie, danseurs, reglages, chargement, erreur, modifier, modifierCategorie, demarrer };
}