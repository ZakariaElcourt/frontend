import React from 'react';
import { Link } from 'react-router-dom';
import { FiArrowLeft } from 'react-icons/fi';

function TermsOfService() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-green-50 py-10 px-4 sm:px-6 lg:px-8">
      <div className="max-w-4xl mx-auto bg-white rounded-xl shadow-md overflow-hidden">
        <div className="p-8">
          <div className="flex items-center mb-6">
            <Link to="/register" className="flex items-center text-green-600 hover:text-green-800 mr-4">
              <FiArrowLeft className="mr-1" /> Retour à l'inscription
            </Link>
            <h1 className="text-2xl font-bold text-gray-900">Conditions Générales d'Utilisation</h1>
          </div>
          
          <div className="prose prose-green max-w-none">
            <p className="text-gray-600 mb-6">
              Dernière mise à jour : {new Date().toLocaleDateString('fr-FR')}
            </p>
            
            <section className="mb-8">
              <h2 className="text-xl font-semibold text-gray-800 mb-4">1. Introduction</h2>
              <p className="mb-4">
                Bienvenue sur notre plateforme de demande de crédit en ligne. Les présentes conditions générales d'utilisation régissent l'accès et l'utilisation de notre service, y compris notre site web, nos applications mobiles et tous les services associés (collectivement désignés comme le "Service").
              </p>
              <p>
                En vous inscrivant, en accédant ou en utilisant notre Service, vous acceptez d'être lié par ces conditions. Si vous n'acceptez pas ces conditions, veuillez ne pas utiliser notre Service.
              </p>
            </section>
            
            <section className="mb-8">
              <h2 className="text-xl font-semibold text-gray-800 mb-4">2. Définitions</h2>
              <ul className="list-disc pl-5 mb-4 space-y-2">
                <li><strong>"Nous", "Notre", "Nos"</strong> désignent la société de crédit opérant ce Service.</li>
                <li><strong>"Vous", "Votre", "Vos"</strong> désignent toute personne accédant ou utilisant le Service.</li>
                <li><strong>"Contenu"</strong> désigne toutes les informations, données, textes, images et autres matériaux soumis via le Service.</li>
                <li><strong>"Compte"</strong> désigne votre inscription et vos informations personnelles sur notre Service.</li>
              </ul>
            </section>
            
            <section className="mb-8">
              <h2 className="text-xl font-semibold text-gray-800 mb-4">3. Inscription et Compte</h2>
              <p className="mb-4">
                Pour utiliser notre Service, vous devez créer un compte en fournissant des informations exactes, complètes et à jour. Vous êtes responsable de la confidentialité de votre mot de passe et de toutes les activités qui se produisent sous votre compte.
              </p>
              <p className="mb-4">
                Vous acceptez de nous informer immédiatement de toute utilisation non autorisée de votre compte ou de toute autre violation de sécurité. Nous ne serons pas responsables des pertes résultant de l'accès non autorisé à votre compte si vous n'avez pas protégé adéquatement vos informations d'identification.
              </p>
              <p>
                Vous devez être âgé d'au moins 18 ans et avoir la capacité juridique de conclure un contrat pour utiliser notre Service.
              </p>
            </section>
            
            <section className="mb-8">
              <h2 className="text-xl font-semibold text-gray-800 mb-4">4. Service de Demande de Crédit</h2>
              <p className="mb-4">
                Notre Service vous permet de soumettre des demandes de crédit, de suivre le statut de vos demandes, de gérer vos prêts existants et d'accéder à des informations relatives à votre solvabilité.
              </p>
              <p className="mb-4">
                <strong>4.1 Demandes de crédit</strong><br/>
                Lorsque vous soumettez une demande de crédit, vous déclarez que toutes les informations fournies sont exactes, complètes et à jour. Toute information fausse ou trompeuse peut entraîner le rejet de votre demande et/ou la résiliation de votre compte.
              </p>
              <p className="mb-4">
                <strong>4.2 Évaluation de crédit</strong><br/>
                Nous utilisons diverses sources d'information pour évaluer votre demande de crédit, y compris les informations que vous nous fournissez, les bases de données de crédit, et d'autres sources pertinentes. En utilisant notre Service, vous consentez à ce que nous effectuions ces vérifications.
              </p>
              <p>
                <strong>4.3 Décisions de crédit</strong><br/>
                Les décisions concernant l'approbation ou le rejet des demandes de crédit sont prises à notre entière discrétion. Nous nous réservons le droit de rejeter toute demande de crédit sans avoir à fournir de justification.
              </p>
            </section>
            
            <section className="mb-8">
              <h2 className="text-xl font-semibold text-gray-800 mb-4">5. Protection des Données Personnelles</h2>
              <p className="mb-4">
                La protection de vos données personnelles est primordiale pour nous. Nous collectons, utilisons et partageons vos informations conformément à notre Politique de Confidentialité, que vous acceptez en utilisant notre Service.
              </p>
              <p>
                En utilisant notre Service, vous consentez à la collecte, au traitement et au stockage de vos données personnelles comme décrit dans notre Politique de Confidentialité.
              </p>
            </section>
            
            <section className="mb-8">
              <h2 className="text-xl font-semibold text-gray-800 mb-4">6. Utilisation Acceptable</h2>
              <p className="mb-4">
                Vous acceptez de ne pas utiliser notre Service pour :
              </p>
              <ul className="list-disc pl-5 mb-4 space-y-2">
                <li>Violer des lois ou réglementations applicables</li>
                <li>Usurper l'identité d'une autre personne ou entité</li>
                <li>Fournir des informations fausses ou trompeuses</li>
                <li>Tenter d'accéder sans autorisation à des parties du Service qui vous sont restreintes</li>
                <li>Interférer avec ou perturber l'intégrité ou les performances du Service</li>
                <li>Transmettre des virus, chevaux de Troie, ou tout autre code malveillant</li>
                <li>Utiliser le Service d'une manière qui pourrait nous nuire ou nuire à d'autres utilisateurs</li>
              </ul>
            </section>
            
            <section className="mb-8">
              <h2 className="text-xl font-semibold text-gray-800 mb-4">7. Propriété Intellectuelle</h2>
              <p className="mb-4">
                Le Service et son contenu original, fonctionnalités et fonctionnalités sont notre propriété et sont protégés par les lois sur les droits d'auteur, les marques commerciales et autres lois sur la propriété intellectuelle.
              </p>
              <p>
                Vous ne devez pas reproduire, distribuer, modifier, créer des œuvres dérivées, afficher publiquement, exécuter publiquement, republier, télécharger, stocker ou transmettre tout contenu du Service, sauf dans la mesure permise par notre Service.
              </p>
            </section>
            
            <section className="mb-8">
              <h2 className="text-xl font-semibold text-gray-800 mb-4">8. Limitation de Responsabilité</h2>
              <p className="mb-4">
                Dans toute la mesure permise par la loi applicable, nous ne serons pas responsables des dommages indirects, accessoires, spéciaux, consécutifs ou punitifs, ou de toute perte de profits ou de revenus, qu'ils surviennent directement ou indirectement, ou de toute perte de données, d'utilisation, de clientèle ou d'autres pertes intangibles, résultant de :
              </p>
              <ul className="list-disc pl-5 mb-4 space-y-2">
                <li>Votre utilisation ou incapacité à utiliser notre Service</li>
                <li>Tout accès non autorisé à nos serveurs et/ou toute information personnelle qui y est stockée</li>
                <li>Toute interruption ou cessation de transmission à ou depuis notre Service</li>
                <li>Tout virus, cheval de Troie ou autre code malveillant qui pourrait être transmis à ou par notre Service</li>
              </ul>
            </section>
            
            <section className="mb-8">
              <h2 className="text-xl font-semibold text-gray-800 mb-4">9. Modifications des Conditions</h2>
              <p className="mb-4">
                Nous nous réservons le droit de modifier ces conditions à tout moment. Les modifications prendront effet dès leur publication sur notre Service. Il est de votre responsabilité de consulter régulièrement ces conditions.
              </p>
              <p>
                Votre utilisation continue du Service après la publication des modifications constitue votre acceptation de ces modifications.
              </p>
            </section>
            
            <section className="mb-8">
              <h2 className="text-xl font-semibold text-gray-800 mb-4">10. Résiliation</h2>
              <p className="mb-4">
                Nous nous réservons le droit de suspendre ou de résilier votre accès au Service immédiatement, sans préavis ni responsabilité, pour quelque raison que ce soit, y compris, sans limitation, si vous enfreignez ces conditions.
              </p>
              <p>
                En cas de résiliation, votre droit d'utiliser le Service cessera immédiatement. Si vous souhaitez résilier votre compte, vous pouvez simplement cesser d'utiliser le Service ou nous contacter pour demander la suppression de votre compte.
              </p>
            </section>
            
            <section className="mb-8">
              <h2 className="text-xl font-semibold text-gray-800 mb-4">11. Loi Applicable</h2>
              <p className="mb-4">
                Ces conditions sont régies et interprétées conformément aux lois françaises, sans égard aux principes de conflits de lois.
              </p>
              <p>
                Tout litige découlant de ou lié à ces conditions sera soumis à la compétence exclusive des tribunaux de Paris, France.
              </p>
            </section>
            
            <section className="mb-8">
              <h2 className="text-xl font-semibold text-gray-800 mb-4">12. Contact</h2>
              <p>
                Si vous avez des questions concernant ces conditions, veuillez nous contacter à l'adresse suivante : legal@credit-app.com
              </p>
            </section>
          </div>
          
          <div className="mt-8 pt-6 border-t border-gray-200">
            <Link to="/register" className="inline-flex items-center px-4 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-green-600 hover:bg-green-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-green-500">
              <FiArrowLeft className="mr-2" /> Retour à l'inscription
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}

export default TermsOfService; 