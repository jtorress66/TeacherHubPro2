import type { BlogMessages } from './marketing-types.ts';

export const blogFr: BlogMessages = {
  blog: {
    nav: 'Blog',
    metaTitle: 'Blog TeacherHubPro : des idées pour les enseignants, les écoles et les familles',
    metaDescription:
      'Des idées pratiques sur la préparation des cours, l’évaluation, les familles, l’IA en classe et les normes de Porto Rico, par l’équipe TeacherHubPro.',
    title: 'Blog',
    intro:
      'Des idées pratiques pour les enseignants, les écoles et les familles qui instruisent à la maison.',
    all: 'Tous les articles',
    empty: 'Pas encore d’articles ici.',
    by: 'Par {author}',
    minutes: '{minutes} min de lecture',
    related: 'À lire aussi',
    rss: 'Suivre le blog (RSS)',
    back: 'Tous les articles',
    topics: 'Thèmes',
    categories: {
      'lesson-planning': 'Préparation des cours',
      grading: 'Évaluation et commentaires',
      families: 'Familles',
      'puerto-rico': 'Porto Rico',
      'ai-classroom': 'L’IA en classe',
      schools: 'Écoles et districts',
    },
    ai: {
      title: 'Aide de l’IA',
      intro:
        'L’IA rédige un brouillon ; vous le lisez, le modifiez et le publiez. Chaque demande coûte quelques centimes et compte dans le budget mensuel de l’assistant d’entreprise.',
      suggest: 'Suggérer des sujets',
      suggesting: 'Recherche de sujets…',
      topicsTitle: 'Sujets suggérés',
      draftThis: 'Rédiger cet article',
      ownTopic: 'Un article sur votre propre sujet',
      angle: 'Ce que l’article doit couvrir (facultatif)',
      draft: 'Rédiger avec l’IA',
      drafting: 'Rédaction du brouillon… environ une minute.',
      failed: 'L’IA n’a pas pu terminer. Veuillez réessayer.',
      tryAgain: 'Réessayer',
      open: 'Ouvrir le brouillon',
      translateTitle: 'Traduire avec l’IA',
      translateIntro:
        'Rédige les langues choisies à partir de cette version. Les versions publiées ne sont jamais remplacées.',
      translate: 'Traduire',
      translating: 'Traduction… environ une minute par langue.',
      translated:
        'Traductions rédigées en brouillon. Ouvrez chaque langue ci-dessus pour la vérifier et la publier.',
      nothingToTranslate: 'Toutes les autres langues sont déjà publiées.',
    },
    admin: {
      title: 'Articles du blog',
      intro:
        'Rédigez des articles pour le blog public. Chaque version linguistique reste un brouillon jusqu’à ce que vous la publiiez.',
      newPost: 'Nouvel article',
      category: 'Catégorie',
      language: 'Langue',
      postTitle: 'Titre',
      create: 'Créer le brouillon',
      none: 'Pas encore d’articles.',
      edit: 'Modifier',
      status_draft: 'Brouillon',
      status_published: 'Publié',
      missing: 'Non rédigé',
      languages: 'Langues',
      slug: 'Adresse web',
      slugHint:
        'Minuscules, chiffres et tirets, comme dans teacherhubpro.com/{locale}/blog/preparer-ses-cours',
      description: 'Description courte',
      descriptionHint:
        'Affichée dans les résultats Google et les aperçus de liens. Idéalement 50 à 160 caractères.',
      body: 'Article',
      bodyHint:
        'Utilisez ## pour les titres, - pour les listes, **gras**, *italique* et [texte du lien](https://…).',
      cover: 'Image de couverture',
      coverHint:
        'PNG, JPEG, WebP ou GIF. Les grandes images sont réduites avant l’envoi ; la position et les données de l’appareil sont supprimées.',
      uploadCover: 'Téléverser la couverture',
      coverAlt: 'Ce que montre la couverture',
      coverAltHint: 'Pour les personnes qui utilisent un lecteur d’écran.',
      save: 'Enregistrer',
      saved: 'Enregistré.',
      publish: 'Publier',
      unpublish: 'Dépublier',
      publishedNotice: 'Publié : il est en ligne sur le blog.',
      unpublishedNotice: 'Retour au brouillon : il n’est plus public.',
      preview: 'Aperçu',
      view: 'Voir sur le site',
      delete: 'Supprimer l’article',
      deleteCheck: 'Oui, supprimer toutes les langues de cet article',
      deleted: 'Article supprimé.',
      problem_description: 'Ajoutez une description d’au moins 50 caractères avant de publier.',
      problem_body: 'Rédigez au moins 300 caractères avant de publier.',
      problem_coverAlt: 'Décrivez l’image de couverture avant de publier.',
      previewNotice:
        'Aperçu : voici à quoi ressemblera l’article. Seuls les super-administrateurs le voient.',
      write: 'Rédiger en {language}',
      coverSaved: 'Couverture enregistrée.',
      brandedCover:
        'Pas encore de photo : cette couverture aux couleurs de la marque est utilisée dans chaque langue, avec le titre de l’article. Envoyez une photo pour l’utiliser à la place.',
      removeCover: 'Retirer la photo',
      coverRemoved:
        'Photo retirée. La couverture aux couleurs de la marque est de nouveau utilisée.',
      author: 'Auteur',
    },
  },
};
