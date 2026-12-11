export function LegalPage() {
  return (
    <div className="space-y-8 max-w-3xl">
      <div>
        <h1 className="text-2xl font-display font-semibold">Mentions légales</h1>
        <p className="text-sm text-hexid-muted mt-1">
          HEXID Mapping — informations légales et licences
        </p>
      </div>

      <section className="card p-6 space-y-3">
        <h2 className="font-medium text-lg">Éditeur</h2>
        <p className="text-sm text-hexid-muted leading-relaxed">
          Application interne de gestion destinée à l’équipe <strong>HEXID Mapping</strong>.
          Slogan : « Donnons vie à vos façades. »
        </p>
        <p className="text-sm text-hexid-muted">
          Contact et informations société : à compléter par l’éditeur (raison sociale,
          adresse, SIRET, responsable de publication).
        </p>
      </section>

      <section className="card p-6 space-y-3">
        <h2 className="font-medium text-lg">Logiciels et licences utilisées</h2>
        <ul className="text-sm text-hexid-muted space-y-2 list-disc pl-5">
          <li>
            <strong>MadMapper</strong> — logiciel de mapping vidéo / projection.
            L’utilisation de MadMapper dans le cadre des prestations HEXID est couverte
            par la ou les licences / factures MadMapper détenues par HEXID.
            Les droits d’usage restent ceux prévus par le contrat de licence MadMapper.
          </li>
          <li>
            <strong>Outils d’intelligence artificielle</strong> — certaines étapes de
            conception, d’assistance technique ou de production de contenus peuvent
            faire appel à des services d’IA (génération, assistance au code, aide à la
            rédaction). Les contenus générés restent sous la responsabilité d’HEXID
            quant à leur usage commercial et à leur conformité légale.
          </li>
          <li>
            <strong>SACEM</strong> — pour toute diffusion publique d’œuvres musicales
            protégées (événements, projections avec bande-son, etc.), HEXID s’engage
            à respecter les obligations de déclaration et de rémunération auprès de
            la SACEM (ou organismes de gestion collective compétents), lorsque
            applicable.
          </li>
          <li>
            <strong>Bibliothèques open source</strong> — cette application utilise
            notamment React, Firebase (SDK client), Lucide, FullCalendar, Tailwind CSS
            et d’autres bibliothèques sous leurs licences respectives (MIT, Apache, etc.).
          </li>
        </ul>
      </section>

      <section className="card p-6 space-y-3">
        <h2 className="font-medium text-lg">Propriété intellectuelle</h2>
        <p className="text-sm text-hexid-muted leading-relaxed">
          Les projets, plans, mappings, contenus visuels et documents produits dans
          le cadre des prestations HEXID restent la propriété d’HEXID et/ou de ses
          clients selon les contrats signés. Toute réutilisation hors du cadre
          contractuel nécessite une autorisation écrite.
        </p>
      </section>

      <section className="card p-6 space-y-3">
        <h2 className="font-medium text-lg">Données personnelles</h2>
        <p className="text-sm text-hexid-muted leading-relaxed">
          L’application traite des données liées aux comptes membres, clients et
          projets (identifiants, coordonnées, historique de prestations). Ces données
          sont hébergées via Firebase (Google) et destinées uniquement à la gestion
          interne d’HEXID. Pour toute demande d’accès, de rectification ou de
          suppression, contacter un administrateur HEXID.
        </p>
      </section>

      <section className="card p-6 space-y-3">
        <h2 className="font-medium text-lg">Hébergement</h2>
        <p className="text-sm text-hexid-muted leading-relaxed">
          Données applicatives : Google Firebase (Auth, Firestore).
          Interface web : selon le déploiement (GitHub Pages, Firebase Hosting ou autre).
        </p>
      </section>

      <p className="text-xs text-hexid-muted">
        Document indicatif — à faire valider / compléter par un conseil juridique si besoin.
        Dernière mise à jour : décembre 2026.
      </p>
    </div>
  );
}
