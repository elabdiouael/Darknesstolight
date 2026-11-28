# Stage 1: Build Spring Boot JAR (Java 21)
FROM maven:3.9-eclipse-temurin-21-alpine AS build
WORKDIR /app

# Mirror officiel dyal Maven Central (Google) bach build f Render/Koyeb ma y-tblockach b 429 Too Many Requests
RUN mkdir -p /root/.m2 && printf '%s\n' \
  '<settings><mirrors><mirror>' \
  '<id>google-maven-central</id>' \
  '<url>https://maven-central.storage-download.googleapis.com/maven2/</url>' \
  '<mirrorOf>central</mirrorOf>' \
  '</mirror></mirrors></settings>' > /root/.m2/settings.xml

COPY pom.xml .
RUN mvn dependency:go-offline -B || true

COPY src ./src
RUN mvn clean package -DskipTests -B

# Stage 2: Lightweight JRE 21 tuned for 512MB RAM free cloud tiers (Render / Koyeb)
FROM eclipse-temurin:21-jre-alpine
WORKDIR /app

COPY --from=build /app/target/*.jar app.jar

# Free tier optimization: RAM cache by default (no Redis needed) + compact JVM memory footprint
ENV APP_CACHE_REDIS_ENABLED=false
ENV JAVA_TOOL_OPTIONS="-XX:+UseSerialGC -XX:MaxRAMPercentage=65.0 -XX:MaxMetaspaceSize=128m -Xss512k"

EXPOSE 4333

ENTRYPOINT ["java", "-jar", "/app/app.jar"]
