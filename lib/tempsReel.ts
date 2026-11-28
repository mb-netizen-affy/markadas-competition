import type { Danseur } from "./supabase";

// Applique un changement reçu en temps réel (ajout, modification, suppression) à une liste de danseurs.
// « garder » dit si le danseur concerne cet écran (ex. sa catégorie) : un danseur déplacé
// vers une autre catégorie disparaît donc de l'ancienne et apparaît dans la nouvelle.
type Changement = { eventType: string; new: unknown; old: unknown };

export function appliquerChangement(
  liste: Danseur[],
  { eventType, new: nouveau, old: ancien }: Changement,
  garder: (d: Danseur) => boolean
): Danseur[] {
  if (eventType === "DELETE") {
    const id = (ancien as { id?: string } | null)?.id;
    return id ? liste.filter((d) => d.id !== id) : liste;
  }
  const d = nouveau as Danseur;
  if (!d?.id) return liste;
  const sans = liste.filter((x) => x.id !== d.id);
  if (!garder(d)) return sans.length === liste.length ? liste : sans;
  const existe = sans.length !== liste.length;
  const res = existe ? liste.map((x) => (x.id === d.id ? d : x)) : [...liste, d];
  return existe ? res : res.sort((a, b) => a.dossard - b.dossard);
}

// Regroupe les appels rapprochés : au plus un appel par « delai » (ex. 20 catégories mises à jour
// pendant un import → un seul rechargement ; des clics en continu → un rechargement toutes les X s)
export function regrouper(f: () => void, delai = 400) {
  let enAttente = false;
  return () => {
    if (enAttente) return;
    enAttente = true;
    setTimeout(() => {
      enAttente = false;
      f();
    }, delai);
  };
}