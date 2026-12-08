// Compte MongoDB du back : readWrite sur la base gamebase seulement (lancé une seule fois, volume vide).
const dbName = process.env.MONGO_INITDB_DATABASE;

db.getSiblingDB(dbName).createUser({
  user: process.env.MONGO_APP_USER,
  pwd: process.env.MONGO_APP_PASSWORD,
  roles: [{ role: 'readWrite', db: dbName }],
});

print(`Compte de l'application ${process.env.MONGO_APP_USER} créé (readWrite sur ${dbName}).`);
