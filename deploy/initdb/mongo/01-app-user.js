// Compte MongoDB de l'application, à moindre privilège (étape 5d).
//
// L'image officielle lance les scripts de /docker-entrypoint-initdb.d UNE SEULE FOIS, au premier démarrage
// (volume vide), avec mongosh, connecté en "root" (MONGO_INITDB_ROOT_USERNAME). Le root a tous les droits
// sur toutes les bases : le back ne doit pas l'utiliser.
//
// On crée MONGO_APP_USER, enregistré dans la base gamebase elle-même, avec le seul rôle "readWrite" sur
// cette base : lire, écrire, créer les index (index unique de entry_details), rien d'autre (ni les autres
// bases, ni la gestion des comptes, ni l'administration du serveur).
// Le back s'y connecte avec spring.mongodb.authentication-database = cette base (MONGO_AUTH_DB).
const dbName = process.env.MONGO_INITDB_DATABASE;

db.getSiblingDB(dbName).createUser({
  user: process.env.MONGO_APP_USER,
  pwd: process.env.MONGO_APP_PASSWORD,
  roles: [{ role: 'readWrite', db: dbName }],
});

print(`Compte de l'application ${process.env.MONGO_APP_USER} créé (readWrite sur ${dbName}).`);
