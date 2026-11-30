# Image Docker du back (étape 5d), en deux étapes ("multi-stage build").
# Étape 1 : on compile le .jar avec le JDK et Maven. Étape 2 : on garde seulement le .jar, dans une image
# qui n'a que le JRE (de quoi exécuter Java, pas de quoi compiler). Le JDK, Maven, le code source et les
# dépendances téléchargées restent dans l'étape 1 et n'arrivent jamais sur le serveur.

# ---------- Étape 1 : build ----------
FROM eclipse-temurin:21-jdk-alpine AS build
WORKDIR /build

# D'abord le Maven Wrapper et le pom.xml seuls, puis le téléchargement des dépendances.
# Docker garde chaque étape en cache : tant que pom.xml ne change pas, les dépendances ne sont pas
# retéléchargées, même si le code change. Le build est beaucoup plus rapide.
COPY .mvn/ .mvn/
COPY mvnw pom.xml ./
# "sh ./mvnw" : fonctionne même si le fichier a perdu son droit d'exécution (copie depuis Windows)
RUN sh ./mvnw --batch-mode --quiet dependency:go-offline

# Puis le code, et le .jar. -DskipTests : les tests ont déjà tourné dans la CI, et ils demandent des
# bases de données que le build Docker n'a pas.
COPY src/ src/
RUN sh ./mvnw --batch-mode --quiet -DskipTests package

# ---------- Étape 2 : exécution ----------
# JRE seul, sur Alpine Linux (une distribution très petite) : moins de place, et moins de programmes
# installés, donc moins de failles possibles.
FROM eclipse-temurin:21-jre-alpine

# Utilisateur sans droits ("-S" : compte système, sans mot de passe ni shell de connexion).
# Si une faille permettait d'exécuter du code dans l'application, il n'aurait pas les droits root
# dans le conteneur.
RUN addgroup -S app && adduser -S -G app app

WORKDIR /app
COPY --from=build /build/target/gamebase-backend-*.jar app.jar

USER app
EXPOSE 8080

# -XX:MaxRAMPercentage=75 : la JVM prend au plus 75 % de la mémoire donnée au conteneur
# (mem_limit dans docker-compose.prod.yml), le reste sert au système et à la mémoire hors tas.
# Forme ["…", "…"] : Java est le processus principal du conteneur et reçoit directement le signal
# d'arrêt de Docker (arrêt propre, connexions aux bases fermées).
ENTRYPOINT ["java", "-XX:MaxRAMPercentage=75", "-jar", "/app/app.jar"]
