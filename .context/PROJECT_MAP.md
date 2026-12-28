# Project: Darknesstolight
_llm_extractor v3.0 · 2026-12-28 16:03 · 46 files · ~14,701 tokens_

> **How to read:** comments and import/using/package lines are stripped; files marked `[sig]` show signatures only: `{ … }` / `...` = body omitted; `[omitted]` = exists in the project but left out (token budget); `***` = redacted secret.

## Overview
**Stack:** Next.js 16, React 19, Three.js, TypeScript, Framer Motion, Axios
**Files:** ts 176, tsx 144, css 104, java 41, py 21, md 6, yaml 4, js 3, dockerfile 2, json 2, text 1, powershell 1, xml 1, properties 1, html 1
**Manifests:**
- `ui/package.json` — scripts: dev=`next dev` | build=`next build` | start=`next start` | lint=`eslint` · deps: @fontsource/amiri@5.3.0, @fontsource/amiri-quran@5.3.0, @fontsource/aref-ruqaa@5.3.1, @fontsource/cormorant-garamond@5.3.0, @fontsource/manrope@5.3.0, @fontsource/noto-kufi-arabic@5.3.0, @fontsource/rajdhani@5.3.0, @neondatabase/serverless@1.2.2, axios@1.21.0, bcryptjs@3.0.3, framer-motion@14.10.1, jose@6.2.18, lucide-react@1.70.0, next@16.4.5, react@19.3.0, react-dom@19.3.0, three@0.187.0 · devDeps: @types/bcryptjs, @types/node, @types/react, @types/react-dom, @types/three, eslint, eslint-config-next, typescript

### API endpoints
- **AuthController**: POST /api/v1/auth/register (register) · POST /api/v1/auth/login (login)
- **HealthController**: GET / (health)
- **HifdController**: GET /api/v1/hifd (summary) · POST /api/v1/hifd/start (start) · POST /api/v1/hifd/review (review) · POST /api/v1/hifd/tasmia (tasmia) · GET /api/v1/hifd/today (today) · GET /api/v1/hifd/plan (plan) · PUT /api/v1/hifd/plan (updatePlan)
- **KhatmaController**: GET /api/v1/khatma (list) · POST /api/v1/khatma (create) · GET /api/v1/khatma/{id} (get) · PUT /api/v1/khatma/{id}/checkpoint (checkpoint) · POST /api/v1/khatma/{id}/share (share) · POST /api/v1/khatma/join (join) · GET /api/v1/khatma/{id}/activity (activity) · DELETE /api/v1/khatma/{id} (delete)
- **KhawatirController**: GET /api/v1/khawatir (list) · POST /api/v1/khawatir (add) · DELETE /api/v1/khawatir/{id} (delete)
- **MeController**: GET /api/v1/me (me)
- **ProgressController**: GET /api/v1/progress/me (getMyDashboard) · POST /api/v1/progress/khatma/update (updatePersonalKhatma) · POST /api/v1/progress/duo/create (createDuoRoom) · POST /api/v1/progress/duo/join (joinDuoRoom) · POST /api/v1/progress/duo/{roomCode}/update (updateDuoProgress) · POST /api/v1/progress/khawatir/add (addKhawatir) · DELETE /api/v1/progress/khawatir/{id} (deleteKhawatir) · POST /api/v1/progress/hifd/review (reviewHifd) · DELETE /api/v1/progress/hifd/{id} (deleteHifd)
- **QuranController**: GET /api/v1/quran/surahs (getAllSurahs) · GET /api/v1/quran/surah/{surahNumber}/audio/{audioEdition} (getSurahWithAudio) · GET /api/v1/quran/surah/{surahNumber}/tafsir/{tafsirEdition} (getSurahWithTafsir) · GET /api/v1/quran/ayah/{surahNumber}/{ayahNumber} (getSpecificAyah) · GET /api/v1/quran/ayah/{surahNumber}/{ayahNumber}/words (getAyahWordByWord) · GET /api/v1/quran/ayah/{surahNumber}/{ayahNumber}/editions/{editions} (getAyahEditions) · GET /api/v1/quran/editions/{type} (getEditions) · GET /api/v1/quran/reciters/audio (getAudioReciters) · GET /api/v1/quran/search (searchQuran) · GET /api/v1/quran/reciters (getReciters) · GET /api/v1/quran/ayah/random (getRandomAyah)

### Front routes
- pages: `/` · `/adhkar` · `/adhkar/[id]` · `/asma` · `/auth` · `/dua` · `/hifd` · `/home` · `/khatma` · `/khatma/[id]` · `/nawafil` · `/profile` · `/qissas` · `/quran` · `/salat`
- api: `/api/v1/[...path] [GET,POST,PUT,PATCH,DELETE]`

### Data models
DuoKhatmaRoom, HifdPlan, HifdRecord, Khatma, KhatmaActivity, Khawatir, User

## Structure
```
Darknesstolight/
  .github/workflows/ (2 files omitted)
  api/
    src/
      main/
        java/com/darktolight/api/
          config/
            ApplicationConfig.java [sig]
            GlobalExceptionHandler.java
            JwtAuthenticationFilter.java [sig]
            JwtService.java [sig]
            RedisConfig.java [sig]
            RestClientConfig.java
            SecurityConfig.java [sig]
          controllers/
            AuthController.java [sig]
            HealthController.java [sig]
            HifdController.java [sig]
            KhatmaController.java [sig]
            KhawatirController.java [sig]
            MeController.java [sig]
            QuranController.java [sig]
            ProgressController.java [omitted]
          dto/
            KhatmaDtos.java
            QuranResponseDto.java
            SurahMetaDto.java
          models/
            DuoKhatmaRoom.java
            HifdPlan.java
            HifdRecord.java
            Khatma.java
            KhatmaActivity.java
            Khawatir.java
            User.java
          repositories/
            DuoKhatmaRoomRepository.java
            HifdPlanRepository.java
            HifdRecordRepository.java
            KhatmaActivityRepository.java
            KhatmaRepository.java
            KhawatirRepository.java
            UserRepository.java
          services/
            AuthService.java [sig]
            CurrentUserService.java [sig]
            GamificationService.java [sig]
            KhatmaService.java [sig]
            ProgressService.java [sig]
            QuranService.java [sig]
            HifdService.java [omitted]
          ApiApplication.java [sig]
        resources/ (1 files omitted)
      test/java/com/darktolight/api/ (1 files omitted)
    Dockerfile
    page.tsx [omitted]
    pom.xml [omitted]
  ui/
    public/ (2 files omitted)
    src/
      app/
        (app)/ (17 files omitted)
        api/v1/[...path]/ (1 files omitted)
        auth/ (1 files omitted)
        layout.tsx
        page.tsx
        globals.css [omitted]
        manifest.ts [omitted]
        motion.css [omitted]
        providers.tsx [omitted]
      components/ (238 files omitted)
      i18n/ (1 files omitted)
      lib/ (154 files omitted)
      services/
        api/
          authService.ts [sig]
          axiosConfig.ts [sig]
          khatmaService.ts [sig]
        quran/ (1 files omitted)
    tools/
      dua/ (4 files omitted)
      khizana/
        README.md
        … +16 files omitted
      sebha/
        README.md
        hall.py [omitted]
        pack.py [omitted]
        sebha.py [omitted]
      dow.ts [omitted]
    … +5 files omitted
  … +6 files omitted
```

## Files

### api/Dockerfile
```dockerfile
FROM maven:3.9-eclipse-temurin-21-alpine AS build
WORKDIR /app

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

FROM eclipse-temurin:21-jre-alpine
WORKDIR /app

COPY --from=build /app/target/*.jar app.jar

ENV APP_CACHE_REDIS_ENABLED=false
ENV JAVA_TOOL_OPTIONS="-XX:+UseSerialGC -XX:MaxRAMPercentage=65.0 -XX:MaxMetaspaceSize=128m -Xss512k"

EXPOSE 4333

ENTRYPOINT ["java", "-jar", "/app/app.jar"]
```

### api/src/main/java/com/darktolight/api/ApiApplication.java · signatures only
```java
@SpringBootApplication
public class ApiApplication {

	public static void main(String[] args) { … }

	private static void configureDatabaseUrlFromEnv() { … }

	private static boolean isBlankEnv(String key) { … }

}
```

### api/src/main/java/com/darktolight/api/config/ApplicationConfig.java · signatures only
```java
@Configuration
@RequiredArgsConstructor
public class ApplicationConfig {

    private final UserRepository userRepository;

    @Bean
    public UserDetailsService userDetailsService() { … }

    @Bean
    public AuthenticationProvider authenticationProvider() { … }

    @Bean
    public AuthenticationManager authenticationManager(AuthenticationConfiguration config) throws Exception { … }

    @Bean
    public PasswordEncoder passwordEncoder() { … }
}
```

### api/src/main/java/com/darktolight/api/config/GlobalExceptionHandler.java
```java
public class GlobalExceptionHandler {
}
```

### api/src/main/java/com/darktolight/api/config/JwtAuthenticationFilter.java · signatures only
```java
@Component
@RequiredArgsConstructor
public class JwtAuthenticationFilter extends OncePerRequestFilter {

    private final JwtService jwtService;
    private final UserDetailsService userDetailsService;

    @Override
    protected void doFilterInternal(@NonNull HttpServletRequest request,
                                    @NonNull HttpServletResponse response,
                                    @NonNull FilterChain filterChain)
            throws ServletException, IOException { … }
}
```

### api/src/main/java/com/darktolight/api/config/JwtService.java · signatures only
```java
@Service
public class JwtService {

    @Value("${jwt.secret:404E635266556A586E3272357538782F413F4428472B4B6250645367566B5970}")
    private String secretKey;

    public String extractUsername(String token) { … }

    public <T> T extractClaim(String token, Function<Claims, T> claimsResolver) { … }

    public String generateToken(UserDetails userDetails) { … }

    public String generateToken(Map<String, Object> extraClaims, UserDetails userDetails) { … }

    public boolean isTokenValid(String token, UserDetails userDetails) { … }

    private boolean isTokenExpired(String token) { … }

    private Date extractExpiration(String token) { … }

    private Claims extractAllClaims(String token) { … }

    private Key getSignInKey() { … }
}
```

### api/src/main/java/com/darktolight/api/config/RedisConfig.java · signatures only
```java
@Configuration
@EnableCaching
@Slf4j
public class RedisConfig implements CachingConfigurer {

    @Value("${app.cache.redis.enabled:true}")
    private boolean redisEnabled;

    @Bean
    public CacheManager cacheManager(ObjectProvider<RedisConnectionFactory> connectionFactoryProvider) { … }

    @Override
    public CacheErrorHandler errorHandler() { … }
}
```

### api/src/main/java/com/darktolight/api/config/RestClientConfig.java
```java
@Configuration
public class RestClientConfig {

    @Bean
    public RestClient restClient() {
        return RestClient.builder().build();
    }
}
```

### api/src/main/java/com/darktolight/api/config/SecurityConfig.java · signatures only
```java
@Configuration
@EnableWebSecurity
@RequiredArgsConstructor
public class SecurityConfig {

    private final JwtAuthenticationFilter jwtAuthFilter;
    private final AuthenticationProvider authenticationProvider;

    @Value("${cors.allowed-origin-patterns:http://localhost:*,http://127.0.0.1:*,http://192.168.*.*:*,https://*.vercel.app,https://localhost,capacitor://localhost}")
    private List<String> allowedOriginPatterns;

    @Bean
    public SecurityFilterChain securityFilterChain(HttpSecurity http) throws Exception { … }

    @Bean
    public CorsConfigurationSource corsConfigurationSource() { … }
}
```

### api/src/main/java/com/darktolight/api/controllers/AuthController.java · signatures only
```java
@RestController
@RequestMapping("/api/v1/auth")
@CrossOrigin(origins = "*")
@RequiredArgsConstructor
public class AuthController {

    private final AuthService authService;

    @PostMapping("/register")
    public ResponseEntity<AuthResponse> register(@RequestBody RegisterRequest request) { … }

    @PostMapping("/login")
    public ResponseEntity<AuthResponse> login(@RequestBody LoginRequest request) { … }

    @Data
    public static class RegisterRequest {
        private String username;
        private String email;
        private String password;
    }

    @Data
    public static class LoginRequest {
        private String email;
        private String password;
    }

    @Data
    @RequiredArgsConstructor
    public static class AuthResponse {
        private final String token;
    }
}
```

### api/src/main/java/com/darktolight/api/controllers/HealthController.java · signatures only
```java
@RestController
public class HealthController {

    @GetMapping({"/", "/health", "/api/v1/health"})
    public Map<String, String> health() { … }
}
```

### api/src/main/java/com/darktolight/api/controllers/HifdController.java · signatures only
```java
@RestController
@RequestMapping("/api/v1/hifd")
@RequiredArgsConstructor
public class HifdController {

    private final HifdService hifdService;
    private final CurrentUserService currentUser;

    @GetMapping
    public List<HifdSurahDto> summary() { … }

    @PostMapping("/start")
    public HifdSurahDto start(@RequestBody HifdStartRequest req) { … }

    @PostMapping("/review")
    public ReviewResultDto review(@RequestBody HifdReviewRequest req) { … }

    @PostMapping("/tasmia")
    public ReviewResultDto tasmia(@RequestBody TasmiaRequest req) { … }

    @GetMapping("/today")
    public HifdTodayDto today() { … }

    @GetMapping("/plan")
    public HifdPlanDto plan() { … }

    @PutMapping("/plan")
    public HifdPlanDto updatePlan(@RequestBody HifdPlanDto req) { … }
}
```

### api/src/main/java/com/darktolight/api/controllers/KhatmaController.java · signatures only
```java
@RestController
@RequestMapping("/api/v1/khatma")
@RequiredArgsConstructor
public class KhatmaController {

    private final KhatmaService khatmaService;
    private final CurrentUserService currentUser;

    @GetMapping
    public List<KhatmaDto> list() { … }

    @PostMapping
    public KhatmaDto create(@RequestBody CreateKhatmaRequest req) { … }

    @GetMapping("/{id}")
    public KhatmaDto get(@PathVariable Long id) { … }

    @PutMapping("/{id}/checkpoint")
    public KhatmaDto checkpoint(@PathVariable Long id, @RequestBody CheckpointRequest req) { … }

    @PostMapping("/{id}/share")
    public KhatmaDto share(@PathVariable Long id) { … }

    @PostMapping("/join")
    public KhatmaDto join(@RequestBody JoinRequest req) { … }

    @GetMapping("/{id}/activity")
    public List<ActivityDto> activity(@PathVariable Long id) { … }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@PathVariable Long id) { … }
}
```

### api/src/main/java/com/darktolight/api/controllers/KhawatirController.java · signatures only
```java
@RestController
@RequestMapping("/api/v1/khawatir")
@RequiredArgsConstructor
public class KhawatirController {

    private final KhawatirRepository khawatirRepository;
    private final CurrentUserService currentUser;

    @GetMapping
    public List<KhatiraDto> list() { … }

    @PostMapping
    public KhatiraDto add(@RequestBody KhatiraRequest req) { … }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@PathVariable Long id) { … }

    private KhatiraDto toDto(Khawatir k) { … }
}
```

### api/src/main/java/com/darktolight/api/controllers/MeController.java · signatures only
```java
@RestController
@RequestMapping("/api/v1/me")
@RequiredArgsConstructor
public class MeController {

    private final CurrentUserService currentUser;

    @GetMapping
    public MeDto me() { … }
}
```

### api/src/main/java/com/darktolight/api/controllers/QuranController.java · signatures only
```java
@RestController
@RequestMapping("/api/v1/quran")
@CrossOrigin(origins = "*")
@RequiredArgsConstructor
public class QuranController {

    private final QuranService quranService;

    @GetMapping("/surahs")
    public ResponseEntity<List<Object>> getAllSurahs() { … }

    @GetMapping("/surah/{surahNumber}/audio/{audioEdition}")
    public ResponseEntity<Object> getSurahWithAudio(
            @PathVariable int surahNumber,
            @PathVariable String audioEdition) { … }

    @GetMapping("/surah/{surahNumber}/tafsir/{tafsirEdition}")
    public ResponseEntity<Object> getSurahWithTafsir(
            @PathVariable int surahNumber,
            @PathVariable String tafsirEdition) { … }

    @GetMapping("/ayah/{surahNumber}/{ayahNumber}")
    public ResponseEntity<Object> getSpecificAyah(
            @PathVariable int surahNumber,
            @PathVariable int ayahNumber,
            @RequestParam(defaultValue = "ar.alafasy") String edition) { … }

    @GetMapping("/ayah/{surahNumber}/{ayahNumber}/words")
    public ResponseEntity<Object> getAyahWordByWord(
            @PathVariable int surahNumber,
            @PathVariable int ayahNumber,
            @RequestParam(defaultValue = "en") String language) { … }

    @GetMapping("/ayah/{surahNumber}/{ayahNumber}/editions/{editions}")
    public ResponseEntity<Object> getAyahEditions(
            @PathVariable int surahNumber,
            @PathVariable int ayahNumber,
            @PathVariable String editions) { … }

    @GetMapping("/editions/{type}")
    public ResponseEntity<Object> getEditions(@PathVariable String type) { … }

    @GetMapping("/reciters/audio")
    public ResponseEntity<List<Map<String, Object>>> getAudioReciters() { … }

    @GetMapping("/search")
    public ResponseEntity<Object> searchQuran(@RequestParam String q) { … }

    @GetMapping("/reciters")
    public ResponseEntity<Object> getReciters() { … }

    @GetMapping("/ayah/random")
    public ResponseEntity<Object> getRandomAyah() { … }
}
```

### api/src/main/java/com/darktolight/api/dto/KhatmaDtos.java
```java
public final class KhatmaDtos {

    private KhatmaDtos() {}

    public record MemberDto(Long id, String username, boolean owner) {}

    public record KhatmaDto(
            Long id,
            String title,
            String template,
            Integer targetDays,
            Integer currentSurah,
            Integer currentAyah,
            Boolean completed,
            String inviteCode,
            boolean owner,
            List<MemberDto> members,
            String lastReadBy,
            LocalDateTime startedAt,
            LocalDateTime lastReadAt
    ) {}

    public record ActivityDto(Long id, String username, String type, Integer surah, Integer ayah, LocalDateTime createdAt) {}

    public record CreateKhatmaRequest(String title, String template, Integer targetDays) {}

    public record CheckpointRequest(int surah, int ayah, int ayahsRead) {}

    public record JoinRequest(String code) {}

    public record HifdStartRequest(int surah, int toAyah) {}

    public record HifdReviewRequest(int surah, int ayah, int quality) {}

    public record HifdSurahDto(int surah, int fromAyah, int toAyah, int count, int due, Integer avgScore) {}

    public record HifdPlanDto(String method, String preset, int dailyNew, int dailyReview, float intervalFactor,
                              int maxInterval, int passThreshold, int manzilDays, int recentDays, int hintWords) {}

    public record ReviewItemDto(int surah, int ayah, Integer lastScore, int intervalDays, String group) {}

    public record SabaqDto(int surah, int fromAyah, int toAyah) {}

    public record HifdTodayDto(HifdPlanDto plan, List<ReviewItemDto> items, SabaqDto sabaq,
                               int dueTotal, int doneToday, int memorized) {}

    public record TasmiaRequest(int surah, int ayah, int accuracy, int mistakes) {}

    public record ReviewResultDto(int surah, int ayah, int quality, boolean passed, int intervalDays,
                                  String nextReviewDate, int points, int totalPoints) {}

    public record KhatiraDto(Long id, Integer surah, Integer ayah, String content, LocalDateTime createdAt) {}

    public record KhatiraRequest(int surah, int ayah, String content) {}

    public record MeDto(Long id, String username, String email, Integer nourPoints, Integer currentStreak, LocalDateTime createdAt) {}
}
```

### api/src/main/java/com/darktolight/api/dto/QuranResponseDto.java
```java
@Data
@JsonIgnoreProperties(ignoreUnknown = true)
public class QuranResponseDto<T> {
    private int code;
    private String status;
    private T data;
}
```

### api/src/main/java/com/darktolight/api/dto/SurahMetaDto.java
```java
@Data
@JsonIgnoreProperties(ignoreUnknown = true)
public class SurahMetaDto {
    private int number;
    private String name;
    private String englishName;
    private String englishNameTranslation;
    private int numberOfAyahs;
    private String revelationType;
}
```

### api/src/main/java/com/darktolight/api/models/DuoKhatmaRoom.java
```java
@Entity
@Table(name = "duo_khatma_rooms")
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class DuoKhatmaRoom {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(unique = true, nullable = false)
    private String roomCode;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "creator_id", nullable = false)
    private User creator;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "partner_id")
    private User partner;

    @Builder.Default
    private Integer currentSurah = 1;

    @Builder.Default
    private Integer currentAyah = 1;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "last_read_by")
    private User lastReadBy;

    @Builder.Default
    private Boolean isCompleted = false;

    @CreationTimestamp
    private LocalDateTime createdAt;

    @UpdateTimestamp
    private LocalDateTime lastReadAt;
}
```

### api/src/main/java/com/darktolight/api/models/HifdPlan.java
```java
@Entity
@Table(name = "hifd_plans")
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class HifdPlan {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @OneToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "user_id", nullable = false, unique = true)
    private User user;

    @Builder.Default
    private String method = "SM2";

    @Builder.Default
    private String preset = "BALANCED";

    @Builder.Default
    private Integer dailyNew = 3;

    @Builder.Default
    private Integer dailyReview = 25;

    @Builder.Default
    private Float intervalFactor = 1.0f;

    @Builder.Default
    private Integer maxInterval = 60;

    @Builder.Default
    private Integer passThreshold = 85;

    @Builder.Default
    private Integer manzilDays = 7;

    @Builder.Default
    private Integer recentDays = 7;

    @Builder.Default
    private Integer hintWords = 1;
}
```

### api/src/main/java/com/darktolight/api/models/HifdRecord.java
```java
@Entity
@Table(name = "hifd_records")
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class HifdRecord {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "user_id", nullable = false)
    private User user;

    @Column(nullable = false)
    private Integer surahNumber;

    @Column(nullable = false)
    private Integer ayahNumber;

    @Builder.Default
    private Integer repetitions = 0;

    @Builder.Default
    private Float easeFactor = 2.5f;

    @Builder.Default
    private Integer intervalDays = 0;

    @Column(nullable = false)
    private LocalDate nextReviewDate;

    private LocalDate memorizedAt;

    private LocalDate lastReviewedAt;

    private Integer lastScore;

    private Integer bestScore;

    private Integer attempts;
}
```

### api/src/main/java/com/darktolight/api/models/Khatma.java
```java
@Entity
@Table(name = "khatmas")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Khatma {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "user_id", nullable = false)
    private User user;

    private String title;

    private String template;

    private Integer targetDays;

    @Column(nullable = false)
    @Builder.Default
    private Integer currentSurah = 1;

    @Column(nullable = false)
    @Builder.Default
    private Integer currentAyah = 1;

    @Builder.Default
    private Boolean isCompleted = false;

    @Column(unique = true)
    private String inviteCode;

    @ManyToMany(fetch = FetchType.LAZY)
    @JoinTable(name = "khatma_members",
            joinColumns = @JoinColumn(name = "khatma_id"),
            inverseJoinColumns = @JoinColumn(name = "user_id"))
    @Builder.Default
    private Set<User> members = new HashSet<>();

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "last_read_by")
    private User lastReadBy;

    @CreationTimestamp
    @Column(updatable = false)
    private LocalDateTime startedAt;

    @UpdateTimestamp
    private LocalDateTime lastReadAt;
}
```

### api/src/main/java/com/darktolight/api/models/KhatmaActivity.java
```java
@Entity
@Table(name = "khatma_activity")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class KhatmaActivity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "khatma_id", nullable = false)
    private Khatma khatma;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "user_id", nullable = false)
    private User user;

    @Column(nullable = false)
    private String type;

    private Integer surah;
    private Integer ayah;

    @CreationTimestamp
    @Column(updatable = false)
    private LocalDateTime createdAt;
}
```

### api/src/main/java/com/darktolight/api/models/Khawatir.java
```java
@Entity
@Table(name = "khawatir")
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Khawatir {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "user_id", nullable = false)
    private User user;

    @Column(nullable = false)
    private Integer surahNumber;

    @Column(nullable = false)
    private Integer ayahNumber;

    @Column(columnDefinition = "TEXT", nullable = false)
    private String content;

    @CreationTimestamp
    @Column(updatable = false)
    private LocalDateTime createdAt;
}
```

### api/src/main/java/com/darktolight/api/models/User.java
```java
@Entity
@Table(name = "users")
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class User {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, unique = true)
    private String username;

    @Column(nullable = false, unique = true)
    private String email;

    private String password;

    @Builder.Default
    private Integer nourPoints = 0;

    @Builder.Default
    private Integer currentStreak = 0;

    private LocalDateTime lastReadDate;

    @CreationTimestamp
    @Column(updatable = false)
    private LocalDateTime createdAt;
}
```

### api/src/main/java/com/darktolight/api/repositories/DuoKhatmaRoomRepository.java
```java
@Repository
public interface DuoKhatmaRoomRepository extends JpaRepository<DuoKhatmaRoom, Long> {
    Optional<DuoKhatmaRoom> findByRoomCode(String roomCode);
    List<DuoKhatmaRoom> findByCreatorIdOrPartnerIdOrderByLastReadAtDesc(Long creatorId, Long partnerId);
}
```

### api/src/main/java/com/darktolight/api/repositories/HifdPlanRepository.java
```java
@Repository
public interface HifdPlanRepository extends JpaRepository<HifdPlan, Long> {
    Optional<HifdPlan> findByUserId(Long userId);
}
```

### api/src/main/java/com/darktolight/api/repositories/HifdRecordRepository.java
```java
@Repository
public interface HifdRecordRepository extends JpaRepository<HifdRecord, Long> {
    Optional<HifdRecord> findByUserIdAndSurahNumberAndAyahNumber(Long userId, Integer surahNumber, Integer ayahNumber);
    List<HifdRecord> findByUserIdOrderBySurahNumberAscAyahNumberAsc(Long userId);
    List<HifdRecord> findByUserIdAndSurahNumber(Long userId, Integer surahNumber);
}
```

### api/src/main/java/com/darktolight/api/repositories/KhatmaActivityRepository.java
```java
@Repository
public interface KhatmaActivityRepository extends JpaRepository<KhatmaActivity, Long> {
    List<KhatmaActivity> findTop30ByKhatmaIdOrderByCreatedAtDesc(Long khatmaId);
    void deleteByKhatmaId(Long khatmaId);
}
```

### api/src/main/java/com/darktolight/api/repositories/KhatmaRepository.java
```java
@Repository
public interface KhatmaRepository extends JpaRepository<Khatma, Long> {
    List<Khatma> findByUserIdOrderByLastReadAtDesc(Long userId);
    Optional<Khatma> findByIdAndUserId(Long khatmaId, Long userId);
    Optional<Khatma> findByInviteCode(String inviteCode);

    @Query("select distinct k from Khatma k left join k.members m " +
            "where k.user.id = :userId or m.id = :userId order by k.lastReadAt desc")
    List<Khatma> findAccessible(@Param("userId") Long userId);
}
```

### api/src/main/java/com/darktolight/api/repositories/KhawatirRepository.java
```java
@Repository
public interface KhawatirRepository extends JpaRepository<Khawatir, Long> {
    List<Khawatir> findByUserIdOrderByCreatedAtDesc(Long userId);
    List<Khawatir> findByUserIdAndSurahNumberAndAyahNumber(Long userId, Integer surahNumber, Integer ayahNumber);
}
```

### api/src/main/java/com/darktolight/api/repositories/UserRepository.java
```java
@Repository
public interface UserRepository extends JpaRepository<User, Long> {
    Optional<User> findByUsername(String username);
    Optional<User> findByEmail(String email);
    boolean existsByUsername(String username);
    boolean existsByEmail(String email);
}
```

### api/src/main/java/com/darktolight/api/services/AuthService.java · signatures only
```java
@Service
@RequiredArgsConstructor
public class AuthService {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;
    private final AuthenticationManager authenticationManager;

    public String register(String username, String email, String password) { … }

    public String login(String email, String password) { … }
}
```

### api/src/main/java/com/darktolight/api/services/CurrentUserService.java · signatures only
```java
@Service
@RequiredArgsConstructor
public class CurrentUserService {

    private final UserRepository userRepository;

    public User get() { … }
}
```

### api/src/main/java/com/darktolight/api/services/GamificationService.java · signatures only
```java
@Service
@RequiredArgsConstructor
public class GamificationService {

    private final UserRepository userRepository;

    @Transactional
    public User awardPointsAndCheckStreak(User user, int ayahsReadCount) { … }

    @Transactional
    public User awardHifdPoints(User user, int points) { … }

    private User award(User user, int basePoints) { … }

    private static int nz(Integer v) { … }
}
```

### api/src/main/java/com/darktolight/api/services/KhatmaService.java · signatures only
```java
@Service
@RequiredArgsConstructor
public class KhatmaService {

    private static final Set<String> TEMPLATES = Set.of("fajr", "ramadan", "usra", "sakina");
    private static final String CODE_CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    private static final SecureRandom RANDOM = new SecureRandom();

    private final KhatmaRepository khatmaRepository;
    private final KhatmaActivityRepository activityRepository;
    private final GamificationService gamificationService;

    @Transactional(readOnly = true)
    public List<KhatmaDto> listMine(User me) { … }

    @Transactional(readOnly = true)
    public KhatmaDto get(Long id, User me) { … }

    @Transactional
    public KhatmaDto create(CreateKhatmaRequest req, User me) { … }

    @Transactional
    public KhatmaDto checkpoint(Long id, CheckpointRequest req, User me) { … }

    @Transactional
    public KhatmaDto share(Long id, User me) { … }

    @Transactional
    public KhatmaDto join(String rawCode, User me) { … }

    @Transactional
    public void leaveOrDelete(Long id, User me) { … }

    @Transactional(readOnly = true)
    public List<ActivityDto> activity(Long id, User me) { … }

    private Khatma loadAccessible(Long id, User me) { … }

    private void log(Khatma k, User u, String type, Integer surah, Integer ayah) { … }

    private String randomCode() { … }

    private KhatmaDto toDto(Khatma k, User me) { … }
}
```

### api/src/main/java/com/darktolight/api/services/ProgressService.java · signatures only
```java
@Service
@RequiredArgsConstructor
public class ProgressService {

    private final KhatmaRepository khatmaRepository;
    private final DuoKhatmaRoomRepository duoRoomRepository;
    private final UserRepository userRepository;
    private final GamificationService gamificationService;

    @Transactional
    public void updatePersonalKhatma(Long khatmaId, Long userId, int surah, int ayah, int ayahsReadCount) { … }

    @Transactional
    public String createDuoRoom(Long creatorId) { … }

    @Transactional
    public void joinDuoRoom(Long partnerId, String roomCode) { … }

    @Transactional
    public void updateDuoKhatmaProgress(String roomCode, Long userId, int surah, int ayah, int ayahsReadCount) { … }
}
```

### api/src/main/java/com/darktolight/api/services/QuranService.java · signatures only
```java
@Service
@RequiredArgsConstructor
@Slf4j
public class QuranService {

    private final RestClient restClient;
    private static final String ALQURAN_CLOUD_BASE_URL = "https://api.alquran.cloud/v1";
    private static final String QURAN_COM_V4_BASE_URL = "https://api.quran.com/api/v4";
    private static final Pattern EDITIONS = Pattern.compile("^[a-z0-9._-]+(,[a-z0-9._-]+){0,5}$");
    private static final Pattern LANGUAGE = Pattern.compile("^[a-z]{2,3}$");

    @Cacheable(value = "quranCache", key = "'surahList'")
    @SuppressWarnings("unchecked")
    public List<Object> getAllSurahs() { … }

    @Cacheable(value = "quranCache", key = "'surah_' + #surahNumber + '_audio_' + #audioEdition")
    public Object getSurahWithAudio(int surahNumber, String audioEdition) { … }

    @Cacheable(value = "quranCache", key = "'surah_' + #surahNumber + '_tafsir_' + #tafsirEdition")
    public Object getSurahWithTafsir(int surahNumber, String tafsirEdition) { … }

    @Cacheable(value = "quranCache", key = "'ayah_' + #surahNumber + '_' + #ayahNumber + '_' + #edition")
    public Object getSpecificAyah(int surahNumber, int ayahNumber, String edition) { … }

    @Cacheable(value = "quranCache", key = "'words2_' + #surahNumber + '_' + #ayahNumber + '_' + #language")
    public Object getAyahWordByWord(int surahNumber, int ayahNumber, String language) { … }

    public Object searchQuran(String keyword) { … }

    public Object getRandomAyah() { … }

    @Cacheable(value = "quranCache", key = "'recitersList'")
    public Object getPopularReciters() { … }

    @Cacheable(value = "quranCache", key = "'audioReciters_v1'", unless = "#result == null || #result.isEmpty()")
    @SuppressWarnings("unchecked")
    public List<Map<String, Object>> getAudioReciters() { … }

    @Cacheable(value = "quranCache", key = "'editions_' + #type")
    public Object getEditions(String type) { … }

    @Cacheable(value = "quranCache", key = "'ayahEditions_' + #surahNumber + '_' + #ayahNumber + '_' + #editions")
    public Object getAyahEditions(int surahNumber, int ayahNumber, String editions) { … }
}
```

### ui/src/app/layout.tsx
```tsx
import type { Metadata, Viewport } from "next";
import { Suspense } from "react";
import "@fontsource/amiri-quran/400.css";
import "@fontsource/amiri/400.css";
import "@fontsource/amiri/700.css";
import "@fontsource/rajdhani/latin-500.css";
import "@fontsource/rajdhani/latin-600.css";
import "@fontsource/rajdhani/latin-700.css";
import "@fontsource/aref-ruqaa/400.css";
import "@fontsource/aref-ruqaa/700.css";
import "@fontsource/manrope/400.css";
import "@fontsource/manrope/500.css";
import "@fontsource/manrope/600.css";
import "@fontsource/manrope/700.css";
import "@fontsource/manrope/800.css";
import "@fontsource/noto-kufi-arabic/400.css";
import "@fontsource/noto-kufi-arabic/600.css";
import "@fontsource/noto-kufi-arabic/700.css";
import "./globals.css";
import "./motion.css";
import { Providers } from "./providers";

export const metadata: Metadata = {
  title: "From Darknesses to Light",
  description: "Lisez, mémorisez et terminez vos khatmas du Coran — seul ou ensemble.",
  manifest: "/manifest.webmanifest",
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "DarkToLight",
    startupImage: [
      { url: "/splash/launch-640x1136.png", media: "(device-width: 320px) and (device-height: 568px) and (-webkit-device-pixel-ratio: 2) and (orientation: portrait)" },
      { url: "/splash/launch-750x1334.png", media: "(device-width: 375px) and (device-height: 667px) and (-webkit-device-pixel-ratio: 2) and (orientation: portrait)" },
      { url: "/splash/launch-1242x2208.png", media: "(device-width: 414px) and (device-height: 736px) and (-webkit-device-pixel-ratio: 3) and (orientation: portrait)" },
      { url: "/splash/launch-1125x2436.png", media: "(device-width: 375px) and (device-height: 812px) and (-webkit-device-pixel-ratio: 3) and (orientation: portrait)" },
      { url: "/splash/launch-828x1792.png", media: "(device-width: 414px) and (device-height: 896px) and (-webkit-device-pixel-ratio: 2) and (orientation: portrait)" },
      { url: "/splash/launch-1242x2688.png", media: "(device-width: 414px) and (device-height: 896px) and (-webkit-device-pixel-ratio: 3) and (orientation: portrait)" },
      { url: "/splash/launch-1170x2532.png", media: "(device-width: 390px) and (device-height: 844px) and (-webkit-device-pixel-ratio: 3) and (orientation: portrait)" },
      { url: "/splash/launch-1284x2778.png", media: "(device-width: 428px) and (device-height: 926px) and (-webkit-device-pixel-ratio: 3) and (orientation: portrait)" },
      { url: "/splash/launch-1179x2556.png", media: "(device-width: 393px) and (device-height: 852px) and (-webkit-device-pixel-ratio: 3) and (orientation: portrait)" },
      { url: "/splash/launch-1290x2796.png", media: "(device-width: 430px) and (device-height: 932px) and (-webkit-device-pixel-ratio: 3) and (orientation: portrait)" },
      { url: "/splash/launch-1206x2622.png", media: "(device-width: 402px) and (device-height: 874px) and (-webkit-device-pixel-ratio: 3) and (orientation: portrait)" },
      { url: "/splash/launch-1320x2868.png", media: "(device-width: 440px) and (device-height: 956px) and (-webkit-device-pixel-ratio: 3) and (orientation: portrait)" },
      { url: "/splash/launch-1260x2736.png", media: "(device-width: 420px) and (device-height: 912px) and (-webkit-device-pixel-ratio: 3) and (orientation: portrait)" }
    ],
  },
  icons: {
    icon: [
      { url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { url: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
    apple: [{ url: "/apple-touch-icon.png", sizes: "180x180", type: "image/png" }],
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  minimumScale: 1,
  maximumScale: 1,
  userScalable: false,
  viewportFit: "cover",
  themeColor: "#020807",
  colorScheme: "dark",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="fr" dir="ltr" data-scroll-behavior="smooth" suppressHydrationWarning style={{ backgroundColor: "#020807" }}>
      <body>
        <Providers>
          {}
          <Suspense fallback={null}>{children}</Suspense>
        </Providers>
      </body>
    </html>
  );
}
```

### ui/src/app/page.tsx
```tsx
import { redirect } from "next/navigation";

export default function Home() {
  redirect("/home");
}
```

### ui/src/services/api/authService.ts · signatures only
```ts
import { apiClient } from "./axiosConfig";

export interface LoginBody { email: string; password: string }
export interface RegisterBody extends LoginBody { username: string }
export interface AuthResponse { token: string }

export const authService = {
    login: async (data: LoginBody) => { … },
    register: async (data: RegisterBody) => { … },
};
```

### ui/src/services/api/axiosConfig.ts · signatures only
```ts
import axios from "axios";

const rawApiUrl = (process.env.NEXT_PUBLIC_API_URL ?? "").trim().replace(/\/+$/, "");
const API_URL = rawApiUrl ? (rawApiUrl.endsWith("/api/v1") ? rawApiUrl : `${rawApiUrl}/api/v1`) : "/api/v1";

export const apiClient = axios.create({
  baseURL: API_URL,
  headers: { "Content-Type": "application/json" },
});

export const getToken = () => ( … );

export const logout = () => { … };

apiClient.interceptors.request.use((config) => { … });

const isPublic = (url?: string) => !!url && /^\/?(quran|auth)\//.test(url.replace(/^(https?:\/\/[^/]+)?\/api\/v1/, ""));

apiClient.interceptors.response.use(
  (r) => r,
  (error) => { … },
);
```

### ui/src/services/api/khatmaService.ts · signatures only
```ts
import { apiClient } from "./axiosConfig";
import { TemplateId } from "@/lib/templates";

export interface Member { id: number; username: string; owner: boolean }

export interface Khatma {
  id: number;
  title: string;
  template: TemplateId;
  targetDays: number;
  currentSurah: number;
  currentAyah: number;
  completed: boolean;
  inviteCode: string | null;
  owner: boolean;
  members: Member[];
  lastReadBy: string | null;
  startedAt: string;
  lastReadAt: string;
}

export interface Activity {
  id: number;
  username: string;
  type: "CREATE" | "JOIN" | "CHECKPOINT" | "COMPLETE";
  surah: number;
  ayah: number;
  createdAt: string;
}

export interface HifdSurah { surah: number; fromAyah: number; toAyah: number; count: number; due: number; avgScore: number | null; weak?: number[] }

export type HifdMethod = "SM2" | "MANZIL";
export type HifdPreset = "INTENSIVE" | "BALANCED" | "LIGHT" | "CUSTOM";

export interface HifdPlan {
  method: HifdMethod;
  preset: HifdPreset;
  dailyNew: number;
  dailyReview: number;
  intervalFactor: number;
  maxInterval: number;
  passThreshold: number;
  manzilDays: number;
  recentDays: number;
  hintWords: number;
}

export type ReviewGroup = "SABQI" | "MANZIL" | "WEAK" | "DUE";
export interface ReviewItem { surah: number; ayah: number; lastScore: number | null; intervalDays: number; group: ReviewGroup }
export interface Sabaq { surah: number; fromAyah: number; toAyah: number }
export interface HifdToday { plan: HifdPlan; items: ReviewItem[]; sabaq: Sabaq | null; dueTotal: number; doneToday: number; memorized: number }

export interface ReviewResult {
  surah: number; ayah: number; quality: number; passed: boolean;
  intervalDays: number; nextReviewDate: string; points: number; totalPoints: number;
}

export interface Me { id: number; username: string; email: string; nourPoints: number; currentStreak: number; createdAt: string }

export const khatmaService = {
  list: async () => ( … ).data,
  get: async (id: number | string) => ( … ).data,
  create: async (body: { title: string; template: TemplateId; targetDays: number }) =>
    ( … ).data,
  checkpoint: async (id: number, surah: number, ayah: number, ayahsRead: number) =>
    ( … ).data,
  share: async (id: number) => ( … ).data,
  join: async (code: string) => ( … ).data,
  activity: async (id: number) => ( … ).data,
  remove: async (id: number) => { … },
};

export const hifdService = {
  summary: async () => ( … ).data,
  start: async (surah: number, toAyah: number) =>
    ( … ).data,
  review: async (surah: number, ayah: number, quality: number) =>
    ( … ).data,
  tasmia: async (surah: number, ayah: number, accuracy: number, mistakes: number) =>
    ( … ).data,
  today: async () => ( … ).data,
  plan: async () => ( … ).data,
  updatePlan: async (plan: HifdPlan) => ( … ).data,
  resetPlan: async () => ( … ).data,
  setRange: async (surah: number, fromAyah: number, toAyah: number) =>
    ( … ).data,
  removeSurah: async (surah: number) => { … },
  resetSurah: async (surah: number) => ( … ).data,
  removeAll: async () => { … },
};

export interface Khatira { id: number; surah: number; ayah: number; content: string; createdAt: string }

export const khawatirService = {
  list: async () => ( … ).data,
  add: async (surah: number, ayah: number, content: string) =>
    ( … ).data,
  remove: async (id: number) => { … },
};

export const userService = {
  me: async () => ( … ).data,
};
```

### ui/tools/khizana/README.md
```md
# Blender objects for the pages

How the 30 juz bookcase (`khizana`) and the turning showcase of the khatmas (`qoubba`) are made, and how to make another object the same way. Everything is scripted: no Blender window, no browser.

**The idea.** Model in Python, compute light, shadow, dirt and worn edges once in Blender, pack them small, and let the page only mix them with wood, leather and brass. No shadow maps and no real-time bounce light: that is why it looks real and stays cheap.

## 1. Setup

- Python 3.13 venv: `pip install bpy shapely numpy opencv-python-headless` (bpy 5.3 is about 400 MB).
- Work folder `/root/khz` (the scripts expect that path): copy this folder there, and put the 2K Poly Haven maps in `tex/` as `<name>_diff.jpg`, `<name>_nor_gl.jpg`, `<name>_rough.jpg`, the room light as `room.hdr`.
- Node packages for packing: `@gltf-transform/core`, `extensions`, `functions`, `meshoptimizer`.

## 2. Model (`model.py`, `modelq.py`)

- Sizes are in three.js axes (x right, y up, z to the viewer). `T()` turns a point into Blender's axes.
- `Build(name)` collects one part per material (wood, relief, brass, cloth...) and gives every plank its own grain direction. Tools: `rbox` (rounded box), `sweep` / `frame` (mouldings), `lathe`, `torus`, `slab` (cut-out shape with rounded front edge), `strap(girih(...))` (interlaced star carving).
- Round every edge a little: a sharp edge is what gives a computer model away.
- Model a repeated thing once: the kiosk is one side drawn six times, the volumes one book drawn 30 times.
- Check face directions before baking (cast rays from the camera and count faces that look away). A flipped face is invisible on the page but fine in a Blender render.
- Aim for under 130,000 triangles on screen. `strap` is the expensive one.

## 3. Bake (`bake.py`, `bakeq.py`)

`Q=.5 python bake.py` takes about 10 minutes on 4 cores, `bakeq.py` about 8. Three channels:

| Channel | What | On the page |
| --- | --- | --- |
| R | daylight of the room | always on |
| G | the object's own lamps | can be dimmed (a shelf, a side) |
| B | dirt in the corners (< .5), worn edges (> .5) | colour and roughness |

- Large flat parts (`bake_img`) go into one light texture. Dense carving (`bake_vert`) keeps its light in the vertices, with no texture at all.
- An object that turns needs a room that is the same from every side (see `bakeq.py`), plus one real directional light on the page.
- Bake with the other objects in place, or their shadows are missing.

## 4. Pack

1. `python pack.py ../../public/khizana/` (or `packq.py`): light as square root in WebP, scales 2.6 (R) and 3.0 (G), matched in the page code. Writes `raw.glb` / `rawq.glb`.
2. `node pack-glb.mjs <out.glb> <raw.glb>`: meshopt compression.

Sizes reached: bookcase 1.24 MB model, 130,000 triangles, 13 draw calls. Kiosk 0.64 MB, 176,000 triangles, 15 draw calls. Textures of both together about 0.75 MB of WebP. The material maps (`khcheb`, `jeld`, `thoub`, `bit`) are shared: reuse them, don't add your own wood.

## 5. On the page

- `src/lib/three/dow.ts` holds the shared part: `photo`, `model`, `room` (reflections), `geoOf`, `texOf`, `litKit` (puts the baked light in a standard material), `woodOf`, `brassOf`, `velvetOf`. Start from `qoubba.ts`, the shorter example.
- Host: `components/three/Table3D` with a `TableMake` (`tawla.ts`). It loads the scene only near the screen, draws only when something moves, and keeps full resolution at rest.
- `keep(x)` registers everything to free; `dispose` runs it. A texture made in `size` or `set` must be freed by hand when it is replaced.
- meshopt positions are 16-bit integers: turn them into floats before `applyMatrix4` (`settle` in `qoubba.ts`), otherwise the object falls apart.
- Reflections must be half float: iPhones can't filter full float.
- Sizes in `model.py` must match the constants at the top of `khizana.ts`, those of `modelq.py` the ones of `qoubba.ts`.

## 6. Memory, the part that can make an iPhone reload the page

A file size says nothing: a texture takes width x height x 4 bytes, plus a third for its smaller copies, however small the WebP is.

- 2048 x 2048 = 21 MB, 1024 = 5.3 MB, 512 = 1.3 MB.
- A drawn canvas counts twice: once on the graphics side, once in the page for as long as the canvas is kept.
- The drawing surface itself costs about 44 bytes per pixel (4x smoothing): a 390 x 550 box at 3x is about 80 MB, more than all its textures.

So, for every object:

1. Masks (gold, ink, writing) as one channel, not four: `sheet(..., { mask: true })`.
2. Empty the canvas once it is uploaded (`sheet` does it).
3. One upload per picture: `texOf` clones the texture to change its repeat, never `new Texture` again.
4. On a phone, light textures of 1024 at most.
5. Shrink the drawing surface to nothing when the object leaves the screen (`tawla.ts` does it, and rebuilds the scene if the phone drops its context).
6. Drop the decoded pictures once they are uploaded: `settled: () => forget(pics)`.
7. On a touch screen at 3x, no edge smoothing (`antialias: false`): 12 bytes a pixel instead of 44, and the stairs are smaller than the eye sees.
8. No two objects drawing at the same time if one screen can't show both.

With these rules the bookcase went from 68 to 28 MB of textures and the kiosk from 64 to 25, with no visible change.

## The board of the Hifd page

`modell.py` (model), `clay.py` (painted clay skin), `bakel.py` (light), `packl.py` (GLB `lou7.glb`, `ldow-b.webp`, `ldow-t.webp`, `ldell.webp`). The board turns, so the light is baked twice: board facing us (red) and turned (green). `lou7a.ts` mixes the two with the angle. The writing stays live: one two-channel canvas per side, and the moment each word appears is worked out from the lines. No cracks inside the painted border, since one could be read as a mark of the text.

## The page stand of the Quran reader

`modelh.py`, `bakeh.py`, `packh.py` make `kersi.glb`: one carved rail panel (repeated along the width), two end pieces, a juz tab and a tassel, all with light per vertex. The pages themselves stay live in `harf.ts`, because they bend under the finger; their edge carries a gilt pattern that breaks up when the book opens.

## Credits (all CC0, from Poly Haven)

- Rosewood Veneer 1, Jenelle van Heerden
- Leather White, Rob Tuytel
- Velour Velvet, colormass and Rico Cilliers
- Lythwood Room (room light), Greg Zaal
```

### ui/tools/sebha/README.md
```md
# Sebha: the gold, glass and silk of the adhkar beads

Pictures rendered with Blender (Cycles), used as sprites by `src/lib/three/adhkar/strand.ts`. The worlds inside the glass stay in the shader (`worlds.ts`).

1. `pip install bpy numpy opencv-python-headless` (Python 3.13). Put `lythwood_room_1k.hdr` (Poly Haven, CC0) in `tex/`.
2. `python hall.py` draws the hall with lit arches that the glass reflects (`tex/hall.exr`).
3. `ROT=.55 python sebha.py` renders the parts to `out/` (a few minutes; `Q=.3` for a quick look).
4. `python pack.py ../../public/sebha/` writes `dhab.webp` (caps at 0 to 105 degrees, spacers at 0 to 90, two pearls), `zjaj.webp` (glass) and `charraba.webp` (tassel). About 0.3 MB in all, 11 MB on the GPU.
```
## Not included
- omitted (budget): 462 files — see `[omitted]` in Structure
- too large: ui/src/i18n/dictionaries.ts (150 KB)
