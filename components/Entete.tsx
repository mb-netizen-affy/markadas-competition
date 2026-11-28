"use client";

import LogoMarkadas from "@/components/LogoMarkadas";
import { useConnexion, Voyant, AlerteHorsLigne } from "@/components/IndicateurConnexion";

// En-tête commun à toutes les pages (logo non cliquable)
export default function Entete({
  titre,
  sousTitre,
  droite,
  children,
}: {
  titre: string;
  sousTitre?: string;
  droite?: React.ReactNode;
  children?: React.ReactNode;
}) {
  const connexion = useConnexion();

  return (
    <header className="sticky top-0 z-20 border-b border-mk-ligne bg-mk-noir/95 backdrop-blur">
      <div className="mx-auto max-w-5xl space-y-3 p-3 sm:p-4">
        <div className="flex items-center gap-2 sm:gap-3">
          {/* Logo non cliquable : les bénévoles ne doivent pas pouvoir remonter vers l'accueil / l'admin */}
          <LogoMarkadas className="h-8 w-8 shrink-0 text-mk-rouge sm:h-10 sm:w-10" />
          <div className="min-w-0 flex-1 border-l border-mk-ligne pl-2 sm:pl-3">
            {/* La taille suit la largeur de l'écran : « COMPÉTITION », « ADMINISTRATION »… ne sont jamais coupés en plein mot */}
            <h1 className="mk-titre line-clamp-2 text-[clamp(0.8rem,3.8vw,1.5rem)] leading-tight [overflow-wrap:normal]">{titre}</h1>
            {sousTitre && (
              <p className="truncate text-[10px] font-semibold uppercase tracking-wider text-mk-gris sm:text-xs">{sousTitre}</p>
            )}
          </div>
          <Voyant etat={connexion} />
          {droite}
        </div>
        <AlerteHorsLigne etat={connexion} />
        {children}
      </div>
    </header>
  );
}

// Écran de chargement / d'erreur
export function Etat({ texte, erreur = false }: { texte: string; erreur?: boolean }) {
  return (
    <div className="flex min-h-screen items-center justify-center p-6">
      <p className={`font-semibold ${erreur ? "text-mk-rouge" : "text-mk-gris"}`}>{texte}</p>
    </div>
  );
}