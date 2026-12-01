import { useState } from "react";
import {
  ArrowUpRight,
  Download,
  ExternalLink,
  Mail,
  MapPin,
  MessageSquare,
  Mic,
  Phone,
  PhoneOff,
} from "lucide-react";
import { AssistantStudio } from "./components/AssistantStudio";
import {
  CERTIFICATES,
  EDUCATION,
  ENGAGEMENTS,
  EXPERIENCES,
  HONORS_AWARDS,
  KEY_METRICS,
  LOUISE_CONTACT,
  QUICK_PROMPTS,
  RECOMMENDATIONS,
  SKILLS_GROUPS,
  UI_COPY,
  type ExperienceCategory,
  type Lang,
} from "./data/louiseProfile";
import { useAssistantSession } from "./hooks/useAssistantSession";

const BOLD_LABELS = [
  "Cours principaux :",
  "Relevant courses:",
  "Activités et associations :",
  "Activities and societies:",
  "Spécialités :",
  "Specialties:",
  "Compétences acquises :",
  "Skills acquired:",
  "Campagnes 360° :",
  "360° campaigns:",
  "Marketing piloté par la donnée :",
  "Data-driven marketing :",
  "Data-driven marketing:",
  "E-commerce :",
  "E-commerce operations:",
  "Animation des réunions mensuelles",
  "Led monthly alignment meetings",
  "Organisation et promotion d'événements",
  "Organized and promoted major events",
  "Partenariats, prospection et initiatives marketing",
  "Built partnerships, prospecting, and marketing initiatives",
  "Gestion des réseaux sociaux",
  "Managed social media channels",
  "Création d'un nouveau système de gestion de la relation client",
  "Built a new Customer Relationship Management (CRM) system",
  "Communication interne et externe",
  "Managed internal and external communications",
  "Participation à la rédaction du rapport d'activité",
  "Co-authored the annual activity report",
];

function renderWithBoldLabels(text: string) {
  const escaped = BOLD_LABELS.map((l) =>
    l.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"),
  );
  const regex = new RegExp(`(${escaped.join("|")})`, "g");
  const parts = text.split(regex);
  return parts.map((part, idx) =>
    BOLD_LABELS.includes(part) ? (
      <strong key={idx} className="font-semibold text-[#141517]">
        {part}
      </strong>
    ) : (
      part
    ),
  );
}

export default function App() {
  const [lang, setLang] = useState<Lang>("fr");
  const [expFilter, setExpFilter] = useState<ExperienceCategory>("all");

  const {
    voiceState,
    isMuted,
    messages,
    isTyping,
    error,
    errorAction,
    clearError,
    recoverAuthSession,
    inputLevelRef,
    outputLevelRef,
    startVoiceCall,
    stopVoiceCall,
    toggleMute,
    sendMessage,
  } = useAssistantSession(lang);

  const copy = UI_COPY[lang];

  const filteredExperiences =
    expFilter === "all"
      ? EXPERIENCES
      : EXPERIENCES.filter((item) => item.category === expFilter);

  const handleAskPrompt = (promptText: string) => {
    const assistantEl = document.getElementById("assistant");
    assistantEl?.scrollIntoView({ behavior: "smooth", block: "start" });
    void sendMessage(promptText);
  };

  return (
    <div className="min-h-screen bg-[#FAF9F6] text-[#141517]">
      {/* Top Bar: Strict 3-Zone Contract */}
      <header className="sticky top-0 z-30 border-b border-[#E5E2DC] bg-[#FAF9F6]/95 backdrop-blur-sm">
        <div className="mx-auto flex max-w-[1200px] items-center justify-between gap-4 px-6 py-4">
          {/* Zone 1: Single-line Brand Wordmark */}
          <a
            href="#assistant"
            className="font-serif text-xl font-medium tracking-tight text-[#141517] whitespace-nowrap shrink-0"
          >
            Louise Bediou
          </a>

          {/* Zone 2: Desktop Single-line Navigation Links */}
          <nav
            aria-label="Primary"
            className="hidden lg:flex items-center gap-4 xl:gap-5 text-xs xl:text-sm font-medium text-[#5B5955]"
          >
            <a
              href="#experience"
              className="transition-colors hover:text-[#141517] hover:underline underline-offset-4 whitespace-nowrap shrink-0"
            >
              {copy.navExperience}
            </a>
            <a
              href="#education"
              className="transition-colors hover:text-[#141517] hover:underline underline-offset-4 whitespace-nowrap shrink-0"
            >
              {copy.navEducation}
            </a>
            <a
              href="#engagements"
              className="transition-colors hover:text-[#141517] hover:underline underline-offset-4 whitespace-nowrap shrink-0"
            >
              {copy.navEngagements}
            </a>
            <a
              href="#skills"
              className="transition-colors hover:text-[#141517] hover:underline underline-offset-4 whitespace-nowrap shrink-0"
            >
              {copy.navSkills}
            </a>
            <a
              href="#recommendations"
              className="transition-colors hover:text-[#141517] hover:underline underline-offset-4 whitespace-nowrap shrink-0"
            >
              {copy.navRecommendations}
            </a>
            <a
              href="#contact"
              className="transition-colors hover:text-[#141517] hover:underline underline-offset-4 whitespace-nowrap shrink-0"
            >
              {copy.navDossier}
            </a>
          </nav>

          {/* Zone 3: Single Primary Action */}
          <div className="shrink-0">
            {voiceState === "idle" ? (
              <button
                type="button"
                onClick={startVoiceCall}
                className="inline-flex items-center gap-2 rounded-lg bg-[#8E5D6E] px-4 py-2 text-xs font-medium text-white transition-colors duration-150 hover:bg-[#744757] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#8E5D6E] whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Mic className="h-3.5 w-3.5" aria-hidden="true" />
                {copy.navCta}
              </button>
            ) : (
              <button
                type="button"
                onClick={stopVoiceCall}
                className="inline-flex items-center gap-2 rounded-lg bg-[#991B1B] px-4 py-2 text-xs font-medium text-white transition-colors duration-150 hover:bg-[#7F1D1D] whitespace-nowrap shrink-0 cursor-pointer"
              >
                <PhoneOff className="h-3.5 w-3.5" aria-hidden="true" />
                {copy.endVoice}
              </button>
            )}
          </div>
        </div>

        {/* Mobile / Tablet Navigation Strip */}
        <nav
          aria-label="Mobile sections"
          className="flex lg:hidden items-center gap-5 overflow-x-auto border-t border-[#E5E2DC] px-6 py-2.5 text-xs font-medium text-[#5B5955]"
        >
          <a
            href="#experience"
            className="transition-colors hover:text-[#141517] whitespace-nowrap shrink-0"
          >
            {copy.navExperience}
          </a>
          <a
            href="#education"
            className="transition-colors hover:text-[#141517] whitespace-nowrap shrink-0"
          >
            {copy.navEducation}
          </a>
          <a
            href="#engagements"
            className="transition-colors hover:text-[#141517] whitespace-nowrap shrink-0"
          >
            {copy.navEngagements}
          </a>
          <a
            href="#skills"
            className="transition-colors hover:text-[#141517] whitespace-nowrap shrink-0"
          >
            {copy.navSkills}
          </a>
          <a
            href="#recommendations"
            className="transition-colors hover:text-[#141517] whitespace-nowrap shrink-0"
          >
            {copy.navRecommendations}
          </a>
          <a
            href="#contact"
            className="transition-colors hover:text-[#141517] whitespace-nowrap shrink-0"
          >
            {copy.navDossier}
          </a>
        </nav>
      </header>

      <main>
        {/* Hero Split: Left Editorial Briefing + Right Live Voice Studio */}
        <section
          id="assistant"
          className="mx-auto max-w-[1200px] px-6 pb-12 pt-10 lg:pt-14"
        >
          <div className="grid grid-cols-1 items-stretch gap-10 lg:grid-cols-12">
            {/* Left Column */}
            <div className="flex flex-col justify-between lg:col-span-6">
              <div>
                {/* Language Segmented Control */}
                <div className="flex items-center justify-start">
                  <div
                    role="group"
                    aria-label="Language"
                    className="inline-flex items-center gap-1 rounded-lg border border-[#E5E2DC] bg-[#F2F0EC] p-1 shrink-0"
                  >
                    <button
                      type="button"
                      onClick={() => setLang("fr")}
                      className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        lang === "fr"
                          ? "bg-white text-[#141517] shadow-xs"
                          : "text-[#5B5955] hover:text-[#141517]"
                      }`}
                    >
                      Français
                    </button>
                    <button
                      type="button"
                      onClick={() => setLang("en")}
                      className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        lang === "en"
                          ? "bg-white text-[#141517] shadow-xs"
                          : "text-[#5B5955] hover:text-[#141517]"
                      }`}
                    >
                      English
                    </button>
                  </div>
                </div>

                <h1
                  className="mt-6 font-serif font-medium tracking-tight text-[#141517] text-balance"
                  style={{ fontSize: "clamp(2.25rem, 3.8vw, 3.35rem)", lineHeight: 1.08 }}
                >
                  {copy.heroTitle}
                </h1>

                <div className="mt-6 flex flex-col gap-5 sm:flex-row sm:items-center">
                  <div className="h-36 w-28 shrink-0 overflow-hidden rounded-2xl border border-[#E5E2DC] bg-[#F2F0EC]">
                    <img
                      src={LOUISE_CONTACT.photoUrl}
                      alt={LOUISE_CONTACT.name}
                      referrerPolicy="no-referrer"
                      className="h-full w-full object-cover object-top"
                    />
                  </div>
                  <p className="max-w-md text-base leading-relaxed text-[#46443F]">
                    {copy.heroLead}
                  </p>
                </div>
              </div>

              {/* Recruiter Prompt Launchers */}
              <div className="mt-8 border-t border-[#E5E2DC] pt-6">
                <p className="text-xs font-medium text-[#5B5955]">
                  {copy.suggestedTitle}
                </p>
                <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {QUICK_PROMPTS[lang].map((prompt) => (
                    <button
                      key={prompt}
                      type="button"
                      onClick={() => handleAskPrompt(prompt)}
                      className="group flex items-center justify-between gap-2 rounded-xl border border-[#E5E2DC] bg-white px-3.5 py-2.5 text-left text-xs font-medium text-[#141517] transition-colors duration-150 hover:border-[#8E5D6E]/45 hover:bg-[#FAF9F6] cursor-pointer"
                    >
                      <span className="line-clamp-2 leading-snug">{prompt}</span>
                      <ArrowUpRight
                        className="h-3.5 w-3.5 shrink-0 text-[#6E6B64] transition-transform duration-150 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-[#8E5D6E]"
                        aria-hidden="true"
                      />
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Right Column: Live Voice & Dialogue Studio */}
            <div className="lg:col-span-6">
              <AssistantStudio
                lang={lang}
                voiceState={voiceState}
                isMuted={isMuted}
                messages={messages}
                isTyping={isTyping}
                error={error}
                errorAction={errorAction}
                onRecoverSession={recoverAuthSession}
                onDismissError={clearError}
                inputLevelRef={inputLevelRef}
                outputLevelRef={outputLevelRef}
                onStartVoice={startVoiceCall}
                onStopVoice={stopVoiceCall}
                onToggleMute={toggleMute}
                onSendMessage={sendMessage}
              />
            </div>
          </div>
        </section>

        {/* Full-Width Key Metrics Strip */}
        <section
          aria-label={copy.metricsTitle}
          className="border-y border-[#E5E2DC] bg-white"
        >
          <div className="mx-auto grid max-w-[1200px] grid-cols-2 divide-y divide-[#E5E2DC] sm:grid-cols-4 sm:divide-x sm:divide-y-0 px-6">
            {KEY_METRICS.map((metric, idx) => (
              <div
                key={metric.value}
                className={`py-7 ${idx > 0 ? "sm:pl-8" : ""} ${idx < 3 ? "sm:pr-6" : ""}`}
              >
                <div className="font-mono text-3xl font-medium tracking-tight text-[#141517] tabular-nums">
                  {metric.value}
                </div>
                <div className="mt-1.5 text-sm font-medium text-[#141517]">
                  {metric.label[lang]}
                </div>
                <div className="mt-0.5 text-xs text-[#5B5955]">
                  {metric.context[lang]}
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Professional Experience & Leadership */}
        <section
          id="experience"
          className="mx-auto max-w-[1200px] px-6 py-16 lg:py-20"
        >
          <div className="flex flex-wrap items-end justify-between gap-6 border-b border-[#E5E2DC] pb-6">
            <h2 className="font-serif text-3xl font-medium tracking-tight text-[#141517] text-balance">
              {copy.expSectionTitle}
            </h2>

            {/* Functional Segmented Filter Tabs */}
            <div
              role="tablist"
              aria-label="Filter experience"
              className="flex items-center gap-1 rounded-lg border border-[#E5E2DC] bg-[#F2F0EC] p-1"
            >
              {(["all", "marketing", "events"] as const).map(
                (category) => (
                  <button
                    key={category}
                    type="button"
                    role="tab"
                    aria-selected={expFilter === category}
                    onClick={() => setExpFilter(category)}
                    className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      expFilter === category
                        ? "bg-white text-[#141517] shadow-xs"
                        : "text-[#5B5955] hover:text-[#141517]"
                    }`}
                  >
                    {copy.expFilters[category]}
                  </button>
                ),
              )}
            </div>
          </div>

          <div
            className={`mt-8 grid grid-cols-1 gap-6 ${
              filteredExperiences.length === 3
                ? "lg:grid-cols-3"
                : filteredExperiences.length === 2
                  ? "md:grid-cols-2"
                  : "md:grid-cols-1 max-w-2xl"
            }`}
          >
            {filteredExperiences.map((exp) => (
              <article
                key={exp.id}
                className="flex flex-col justify-between rounded-2xl border border-[#E5E2DC] bg-white p-6"
              >
                <div>
                  <div className="flex flex-wrap items-center gap-2 text-xs text-[#5B5955]">
                    <span className="font-mono tabular-nums text-[#8E5D6E] font-medium">
                      {exp.period[lang]}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{exp.organization[lang]}</span>
                    <span aria-hidden="true">·</span>
                    <span>{exp.location[lang]}</span>
                  </div>

                  <h3 className="mt-2 font-serif text-xl font-medium tracking-tight text-[#141517]">
                    {exp.role[lang]}
                  </h3>

                  <p className="mt-2.5 text-sm leading-relaxed text-[#46443F]">
                    {exp.summary[lang]}
                  </p>

                  <ul className="mt-4 space-y-2 border-t border-[#E5E2DC] pt-4 text-sm leading-relaxed text-[#46443F]">
                    {exp.highlights[lang].map((line, i) => (
                      <li key={i} className="flex gap-2.5">
                        <span
                          aria-hidden="true"
                          className="mt-2 h-1 w-1 shrink-0 rounded-full bg-[#8E5D6E]"
                        />
                        <span>{renderWithBoldLabels(line)}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="mt-6 flex flex-wrap items-center justify-between gap-4 border-t border-[#E5E2DC] pt-4">
                  <p className="text-xs text-[#5B5955]">
                    {exp.tools[lang].join(" · ")}
                  </p>
                  <button
                    type="button"
                    onClick={() => handleAskPrompt(exp.askPrompt[lang])}
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-[#8E5D6E] transition-colors hover:text-[#744757] whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <MessageSquare className="h-3.5 w-3.5" aria-hidden="true" />
                    {copy.askAboutRole}
                  </button>
                </div>
              </article>
            ))}
          </div>
        </section>

        {/* Formation / Education */}
        <section
          id="education"
          className="border-t border-[#E5E2DC] bg-white py-16 lg:py-20"
        >
          <div className="mx-auto max-w-[1200px] px-6">
            <h2 className="font-serif text-3xl font-medium tracking-tight text-[#141517] text-balance">
              {copy.eduSectionTitle}
            </h2>

            <div className="mt-10 grid grid-cols-1 gap-12 lg:grid-cols-12">
              {/* Academic Column */}
              <div className="lg:col-span-7">
                <h3 className="border-b border-[#E5E2DC] pb-3 text-sm font-semibold text-[#141517]">
                  {copy.eduHeading}
                </h3>
                <div className="divide-y divide-[#E5E2DC]">
                  {EDUCATION.map((edu) => (
                    <div key={edu.id} className="py-5">
                      <div className="flex flex-wrap items-center gap-2 text-xs text-[#5B5955]">
                        <span className="font-mono font-medium text-[#8E5D6E] tabular-nums">
                          {edu.period[lang]}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>{edu.location[lang]}</span>
                      </div>
                      <h4 className="mt-1.5 font-serif text-xl sm:text-2xl font-medium tracking-tight text-[#141517]">
                        {edu.institution}
                      </h4>
                      <div className="mt-1 text-sm font-semibold text-[#8E5D6E]">
                        {edu.degree[lang]}
                      </div>
                      <div className="mt-2 space-y-1.5 text-sm leading-relaxed text-[#5B5955]">
                        {edu.details[lang].map((line, idx) => (
                          <p key={idx}>{renderWithBoldLabels(line)}</p>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Certificats & Honors Column */}
              <div className="lg:col-span-5">
                <h3 className="border-b border-[#E5E2DC] pb-3 text-sm font-semibold text-[#141517]">
                  {copy.certsHeading}
                </h3>
                <div className="divide-y divide-[#E5E2DC]">
                  {CERTIFICATES.map((cert) => (
                    <div key={cert.id} className="py-4">
                      <div className="flex flex-wrap items-center gap-2 text-xs text-[#5B5955]">
                        <span className="font-mono font-medium text-[#8E5D6E] tabular-nums">
                          {cert.issued[lang]}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>{cert.issuer}</span>
                      </div>
                      <div className="mt-1 text-sm font-semibold text-[#141517]">
                        {cert.title[lang]}
                      </div>
                    </div>
                  ))}
                </div>

                {/* Honors and awards */}
                <h3 className="mt-10 border-b border-[#E5E2DC] pb-3 text-sm font-semibold text-[#141517]">
                  {copy.honorsHeading}
                </h3>
                <div className="divide-y divide-[#E5E2DC]">
                  {HONORS_AWARDS.map((award) => (
                    <div key={award.id} className="py-4">
                      <div className="text-xs font-mono font-medium text-[#8E5D6E] tabular-nums">
                        {award.issued[lang]}
                      </div>
                      <div className="mt-1 text-sm font-semibold text-[#141517]">
                        {award.title[lang]}
                      </div>
                      <p className="mt-1.5 text-sm leading-relaxed text-[#5B5955]">
                        {award.description[lang]}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Engagements et expériences extracurriculaires */}
        <section
          id="engagements"
          className="border-t border-[#E5E2DC] bg-[#FAF9F6] py-16 lg:py-20"
        >
          <div className="mx-auto max-w-[1200px] px-6">
            <h2 className="font-serif text-3xl font-medium tracking-tight text-[#141517] text-balance">
              {copy.engagementsSectionTitle}
            </h2>

            <div className="mt-10 grid grid-cols-1 gap-8 lg:grid-cols-12">
              <div className="lg:col-span-6">
                <div className="divide-y divide-[#E5E2DC] rounded-2xl border border-[#E5E2DC] bg-white px-6">
                  {ENGAGEMENTS.filter((eng) => !eng.roles).map((eng) => (
                    <div key={eng.id} className="py-5">
                      <div className="text-xs font-mono font-medium text-[#8E5D6E] tabular-nums">
                        {eng.period[lang]}
                      </div>
                      <h3 className="mt-1 font-serif text-lg sm:text-xl font-medium tracking-tight text-[#141517]">
                        {eng.organization[lang]}
                      </h3>
                      {eng.role && (
                        <div className="mt-0.5 text-sm font-semibold text-[#8E5D6E]">
                          {eng.role[lang]}
                        </div>
                      )}
                      {eng.description && (
                        <p className="mt-1.5 whitespace-pre-line text-sm leading-relaxed text-[#5B5955]">
                          {renderWithBoldLabels(eng.description[lang])}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              <div className="lg:col-span-6">
                <div className="divide-y divide-[#E5E2DC] rounded-2xl border border-[#E5E2DC] bg-white px-6">
                  {ENGAGEMENTS.filter((eng) => Boolean(eng.roles)).map((eng) => (
                    <div key={eng.id} className="py-6">
                      <div className="text-xs font-mono font-medium text-[#8E5D6E] tabular-nums">
                        {eng.period[lang]}
                      </div>
                      <h3 className="mt-1 font-serif text-xl font-medium tracking-tight text-[#141517]">
                        {eng.organization[lang]}
                      </h3>
                      {eng.roles && (
                        <div className="mt-4 space-y-4 pl-2">
                          {eng.roles.map((sub, idx) => (
                            <div
                              key={`${eng.id}-${idx}`}
                              className="relative pl-5"
                            >
                              <span
                                aria-hidden="true"
                                className="absolute left-0 top-2 h-2 w-2 rounded-full bg-[#8E5D6E]"
                              />
                              <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                                <span className="text-sm font-semibold text-[#8E5D6E]">
                                  {sub.role[lang]}
                                </span>
                                <span aria-hidden="true" className="text-xs text-[#6E6B64]">
                                  ·
                                </span>
                                <span className="text-xs font-mono text-[#6E6B64] tabular-nums">
                                  {sub.period[lang]}
                                </span>
                              </div>
                              <p className="mt-1 text-sm leading-relaxed text-[#5B5955]">
                                {sub.description[lang]}
                              </p>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Outils, langues et compétences */}
        <section
          id="skills"
          className="border-t border-[#E5E2DC] bg-white py-16 lg:py-20"
        >
          <div className="mx-auto max-w-[1200px] px-6">
            <h2 className="font-serif text-3xl font-medium tracking-tight text-[#141517] text-balance">
              {copy.skillsHeading}
            </h2>

            <dl className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {SKILLS_GROUPS.map((group) => (
                <div
                  key={group.title.en}
                  className="rounded-2xl border border-[#E5E2DC] bg-[#FAF9F6] p-6"
                >
                  <dt className="text-sm font-semibold text-[#8E5D6E]">
                    {group.title[lang]}
                  </dt>
                  <dd className="mt-2 text-sm leading-relaxed text-[#141517]">
                    {typeof group.items === "string"
                      ? group.items
                      : group.items[lang]}
                  </dd>
                </div>
              ))}
            </dl>
          </div>
        </section>

        {/* Recommendations */}
        <section
          id="recommendations"
          className="border-t border-[#E5E2DC] bg-[#FAF9F6] py-16 lg:py-20"
        >
          <div className="mx-auto max-w-[1200px] px-6">
            <div className="border-b border-[#E5E2DC] pb-6">
              <h2 className="font-serif text-3xl font-medium tracking-tight text-[#141517] text-balance">
                {copy.recommendationsTitle}
              </h2>
              <p className="mt-2 text-sm text-[#5B5955]">
                {copy.recommendationsSubtitle}
              </p>
            </div>

            <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2">
              {RECOMMENDATIONS.map((rec) => (
                <article
                  key={rec.id}
                  className="flex flex-col justify-between rounded-2xl border border-[#E5E2DC] bg-white p-6"
                >
                  <blockquote className="text-sm leading-relaxed text-[#2C2B28]">
                    “{rec.quote[lang]}”
                  </blockquote>

                  <div className="mt-6 border-t border-[#E5E2DC] pt-4">
                    <div className="font-serif text-lg font-medium tracking-tight text-[#141517]">
                      {rec.author}
                    </div>
                    <div className="mt-0.5 text-xs font-medium text-[#8E5D6E]">
                      {rec.role[lang]} · {rec.organization}
                    </div>
                    <div className="mt-1 text-xs text-[#5B5955]">
                      {rec.relationship[lang]}
                    </div>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* Contact & CV Dossier */}
        <section
          id="contact"
          className="border-t border-[#E5E2DC] bg-white py-16 lg:py-20"
        >
          <div className="mx-auto max-w-[1200px] px-6">
            <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
              <div className="flex flex-col justify-between lg:col-span-5">
                <div>
                  <h2 className="font-serif text-3xl font-medium tracking-tight text-[#141517] text-balance">
                    {copy.dossierTitle}
                  </h2>
                  <p className="mt-3 text-sm leading-relaxed text-[#46443F]">
                    {copy.dossierSubtitle}
                  </p>

                  <div className="mt-6 flex flex-wrap items-center gap-3">
                    <a
                      href={LOUISE_CONTACT.cvUrl}
                      download="CV_Louise_Bediou.pdf"
                      className="inline-flex items-center gap-2 rounded-lg bg-[#8E5D6E] px-4 py-2.5 text-xs font-medium text-white transition-colors duration-150 hover:bg-[#744757] whitespace-nowrap shrink-0"
                    >
                      <Download className="h-3.5 w-3.5" aria-hidden="true" />
                      {copy.downloadPdf}
                    </a>
                    <a
                      href={LOUISE_CONTACT.cvUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-2 rounded-lg border border-[#E5E2DC] bg-[#FAF9F6] px-4 py-2.5 text-xs font-medium text-[#141517] transition-colors duration-150 hover:bg-[#F2F0EC] whitespace-nowrap shrink-0"
                    >
                      <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                      {copy.openPdf}
                    </a>
                  </div>
                </div>

                <div className="mt-10 border-t border-[#E5E2DC] pt-6">
                  <div className="space-y-3 text-sm text-[#46443F]">
                    <div className="flex items-center gap-3">
                      <Mail className="h-4 w-4 text-[#8E5D6E]" aria-hidden="true" />
                      <a
                        href={`mailto:${LOUISE_CONTACT.email}`}
                        className="font-medium text-[#141517] hover:underline"
                      >
                        {LOUISE_CONTACT.email}
                      </a>
                    </div>
                    <div className="flex items-center gap-3">
                      <Phone className="h-4 w-4 text-[#8E5D6E]" aria-hidden="true" />
                      <a
                        href="tel:+33771784845"
                        className="font-mono tabular-nums text-[#141517] hover:underline"
                      >
                        {LOUISE_CONTACT.phone}
                      </a>
                    </div>
                    <div className="flex items-center gap-3">
                      <MapPin className="h-4 w-4 text-[#8E5D6E]" aria-hidden="true" />
                      <span>{LOUISE_CONTACT.location}</span>
                    </div>
                    <div className="flex items-center gap-3">
                      <ArrowUpRight
                        className="h-4 w-4 text-[#8E5D6E]"
                        aria-hidden="true"
                      />
                      <a
                        href={LOUISE_CONTACT.linkedin}
                        target="_blank"
                        rel="noreferrer"
                        className="text-[#141517] hover:underline"
                      >
                        {LOUISE_CONTACT.linkedinLabel}
                      </a>
                    </div>
                  </div>
                </div>
              </div>

              <div className="lg:col-span-7">
                <div className="overflow-hidden rounded-2xl border border-[#E5E2DC] bg-[#FAF9F6]">
                  <iframe
                    src={`${LOUISE_CONTACT.cvUrl}#view=FitH`}
                    title="CV Louise Bediou"
                    className="h-[560px] w-full border-0"
                  />
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* Quiet Editorial Footer */}
      <footer className="border-t border-[#E5E2DC] bg-[#FAF9F6] py-8">
        <div className="mx-auto flex max-w-[1200px] flex-wrap items-center justify-between gap-4 px-6 text-xs text-[#5B5955]">
          <span>© 2026 Louise Bediou · EFAP Paris</span>
          <div className="flex items-center gap-4">
            <a
              href={`mailto:${LOUISE_CONTACT.email}`}
              className="hover:text-[#141517] hover:underline"
            >
              {LOUISE_CONTACT.email}
            </a>
            <span aria-hidden="true">·</span>
            <a
              href={LOUISE_CONTACT.linkedin}
              target="_blank"
              rel="noreferrer"
              className="hover:text-[#141517] hover:underline"
            >
              LinkedIn
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}
