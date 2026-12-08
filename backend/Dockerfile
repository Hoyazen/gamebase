# Image du back en deux étapes : on compile avec le JDK, puis on ne garde que le .jar sur un JRE.

# ---------- Étape 1 : build ----------
FROM eclipse-temurin:25-jdk-alpine AS build
WORKDIR /build

# pom.xml d'abord : les dépendances restent en cache tant qu'il ne change pas
COPY .mvn/ .mvn/
COPY mvnw pom.xml ./
# "sh" au cas où le droit d'exécution s'est perdu sous Windows
RUN sh ./mvnw --batch-mode --quiet dependency:go-offline

# Tests sautés : ils tournent en CI et demandent des bases
COPY src/ src/
RUN sh ./mvnw --batch-mode --quiet -DskipTests package

# ---------- Étape 2 : exécution ----------
# JRE Alpine : image plus petite, moins de failles possibles
FROM eclipse-temurin:25-jre-alpine

# Utilisateur sans droits, pas root
RUN addgroup -S app && adduser -S -G app app

WORKDIR /app
COPY --from=build /build/target/gamebase-backend-*.jar app.jar

USER app
EXPOSE 8080

# 75 % de la mémoire du conteneur pour la JVM. Forme ["…"] : Java reçoit le signal d'arrêt de Docker.
ENTRYPOINT ["java", "-XX:MaxRAMPercentage=75", "-jar", "/app/app.jar"]
