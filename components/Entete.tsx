"use client";

import { useEffect, useRef, useState } from "react";
import { useConnexion, Voyant, AlerteHorsLigne } from "@/components/IndicateurConnexion";

// En-tête commun à toutes les pages (logo non cliquable)
// Le logo est lu dans public/logo-markadas.png ; s'il manque, on affiche "MARKADAS" en rouge.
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
  const [logoOk, setLogoOk] = useState(true);
  const imgRef = useRef<HTMLImageElement>(null);
  const connexion = useConnexion();

  // Si l'image a déjà échoué avant que la page soit interactive, onError ne se déclenche pas :
  // on vérifie donc au chargement de la page si le logo s'est bien affiché.
  useEffect(() => {
    const img = imgRef.current;
    if (img && img.complete && img.naturalWidth === 0) setLogoOk(false);
  }, []);

  return (
    <header className="sticky top-0 z-20 border-b border-mk-ligne bg-mk-noir/95 backdrop-blur">
      <div className="mx-auto max-w-5xl space-y-3 p-3 sm:p-4">
        <div className="flex items-center gap-2 sm:gap-3">
          {/* Logo non cliquable : les bénévoles ne doivent pas pouvoir remonter vers l'accueil / l'admin */}
          <div className="shrink-0">
            {logoOk ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                ref={imgRef}
                src="/logo-markadas.png"
                alt="Markadas"
                className="h-8 w-auto sm:h-10"
                onError={() => setLogoOk(false)}
              />
            ) : (
              <span className="mk-titre text-lg text-mk-rouge sm:text-xl">Markadas</span>
            )}
          </div>
          <div className="min-w-0 flex-1 border-l border-mk-ligne pl-2 sm:pl-3">
            {/* Plus petit sur téléphone pour qu'un mot comme « COMPÉTITION » ne soit jamais coupé en deux */}
            <h1 className="mk-titre line-clamp-2 break-words text-base leading-tight sm:text-2xl">{titre}</h1>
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