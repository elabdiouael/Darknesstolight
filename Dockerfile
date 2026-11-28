# Root Dockerfile l SnapDeploy / Railway / Render (ila ma derch Root Directory: api, kay-bni api/ automatiquement!)
FROM maven:3.9-eclipse-temurin-21-alpine AS build
WORKDIR /app

RUN mkdir -p /root/.m2 && printf '%s\n' \
  '<settings><mirrors><mirror>' \
  '<id>google-maven-central</id>' \
  '<url>https://maven-central.storage-download.googleapis.com/maven2/</url>' \
  '<mirrorOf>central</mirrorOf>' \
  '</mirror></mirrors></settings>' > /root/.m2/settings.xml

COPY api/pom.xml ./pom.xml
RUN mvn dependency:go-offline -B || true

COPY api/src ./src
RUN mvn clean package -DskipTests -B

FROM eclipse-temurin:21-jre-alpine
WORKDIR /app

COPY --from=build /app/target/*.jar app.jar

ENV PORT=8080
ENV APP_CACHE_REDIS_ENABLED=false
ENV JAVA_TOOL_OPTIONS="-XX:+UseSerialGC -XX:MaxRAMPercentage=65.0 -XX:MaxMetaspaceSize=128m -Xss512k"

EXPOSE 8080

ENTRYPOINT ["java", "-jar", "/app/app.jar"]
