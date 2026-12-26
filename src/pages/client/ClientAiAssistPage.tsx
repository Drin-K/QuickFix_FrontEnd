import { useDraft } from "@/hooks/useDraft";
import { ApiError } from "@/api/api";
import { ClientLayout } from "@/layouts/ClientLayout";
import { routePaths } from "@/routes/routePaths";
import { assistBookingWithAi } from "@/services/booking.service";
import type { BookingAssistResponse } from "@/types/booking.types";
import { clearAuthSession } from "@/utils/auth";
import { FormEvent, useMemo, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";

type ChatMessage = {
  id: number;
  role: "user" | "assistant";
  text: string;
  result?: BookingAssistResponse;
};

const promptIdeas = [
  "Lavaman i kuzhines po pikon dhe ka ere te rende.",
  "Dera e banjos nuk mbyllet dhe brava ngec shpesh.",
  "Kondicioneri ndizet por nuk ftoh, ben zhurme cdo pak minuta.",
  "Priza ne sallon nuk punon dhe ndonjehere del shkendije.",
];

const urgencyLabel: Record<string, string> = {
  low: "Low",
  medium: "Medium",
  high: "High",
  emergency: "Emergency",
};

export const ClientAiAssistPage = () => {
  const navigate = useNavigate();
  const descriptionInput = useRef<HTMLTextAreaElement>(null);
  const [problemDescription, setProblemDescription] = useDraft("problemDescription", "");
  const [budgetHint, setBudgetHint] = useDraft("budgetHint", "");
  const [currency, setCurrency] = useDraft("currency", "EUR");
  const [maxServices, setMaxServices] = useDraft("maxServices", 3);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  const canSubmit = useMemo(
    () => problemDescription.trim().length >= 12 && !isSubmitting,
    [isSubmitting, problemDescription],
  );

  const addPromptIdea = (idea: string) => {
    setProblemDescription(idea);
    descriptionInput.current?.focus();
    setErrorMessage("");
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const cleanedDescription = problemDescription.trim();
    if (cleanedDescription.length < 12) {
      setErrorMessage("Write at least a short problem description (12+ characters).");
      return;
    }

    const userMessage: ChatMessage = {
      id: Date.now(),
      role: "user",
      text: cleanedDescription,
    };

    setMessages((current) => [...current, userMessage]);
    setErrorMessage("");
    setIsSubmitting(true);

    try {
      const budgetValue = budgetHint.trim().length > 0 ? Number(budgetHint) : undefined;
      const response = await assistBookingWithAi({
        problemDescription: cleanedDescription,
        budgetHint: Number.isFinite(budgetValue) ? budgetValue : undefined,
        currency: currency.trim() || undefined,
        maxRecommendedServices: maxServices,
      });

      const assistantMessage: ChatMessage = {
        id: Date.now() + 1,
        role: "assistant",
        text: response.triageReasoning,
        result: response,
      };

      setMessages((current) => [...current, assistantMessage]);
      setProblemDescription((current) =>
        current.trim() === cleanedDescription ? "" : current,
      );
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) {
        clearAuthSession();
        navigate(routePaths.login);
        return;
      }

      if (error instanceof ApiError) {
        setErrorMessage(error.message);
      } else {
        setErrorMessage("We could not analyze this request right now.");
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <ClientLayout>
      <section className="section ai-assist-page">
        <div className="container">
          <div className="section-heading">
            <span className="eyebrow">AI Booking Assist</span>
            <h1 className="page-placeholder__title">What needs fixing?</h1>
          </div>

          <div className="ai-assist-layout">
            <div className="ai-assist-chat">
              {messages.length === 0 ? (
                <div className="ai-assist-empty">
                  <strong>Try an example or describe your own repair.</strong>
                  <div className="ai-assist-prompt-ideas">
                    {promptIdeas.map((idea) => (
                      <button
                        key={idea}
                        className="ai-assist-prompt-chip"
                        type="button"
                        onClick={() => addPromptIdea(idea)}
                      >
                        {idea}
                      </button>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="ai-assist-thread">
                  {messages.map((message) => {
                    const result = message.result;

                    return (
                      <article
                        key={message.id}
                        className={`ai-assist-message ai-assist-message--${message.role}`}
                      >
                        <div className="ai-assist-message__bubble">
                          <span>{message.text}</span>
                        </div>

                        {message.role === "assistant" && result ? (
                          <div className="ai-assist-result">
                            <div className="ai-assist-result__header">
                              <strong>{result.ticket.title}</strong>
                              <span>
                                {urgencyLabel[result.ticket.urgency] ??
                                  result.ticket.urgency}
                              </span>
                            </div>

                            <div className="ai-assist-result__grid">
                              <div>
                                <small>Category</small>
                                <p>{result.ticket.category?.name ?? "General Repair"}</p>
                              </div>
                              <div>
                                <small>Duration</small>
                                <p>{result.ticket.expectedDurationHours}h</p>
                              </div>
                              <div>
                                <small>Complexity</small>
                                <p>{result.ticket.complexityScore}/10</p>
                              </div>
                              <div>
                                <small>Estimate</small>
                                <p>
                                  {result.estimate.currency} {result.estimate.min}
                                  {" - "}
                                  {result.estimate.max}
                                </p>
                              </div>
                            </div>

                            {result.ticket.suggestedMaterials.length > 0 ? (
                              <div className="ai-assist-materials">
                                {result.ticket.suggestedMaterials.map((material) => (
                                  <span key={material}>{material}</span>
                                ))}
                              </div>
                            ) : null}

                            <div className="ai-assist-services">
                              <h3>Recommended services</h3>
                              {result.recommendedServices.length === 0 ? (
                                <p>No direct matches yet.</p>
                              ) : (
                                <div className="ai-assist-service-list">
                                  {result.recommendedServices.map((service) => (
                                    <article
                                      key={service.id}
                                      className="ai-assist-service-card"
                                    >
                                      <div className="ai-assist-service-card__top">
                                        <strong>{service.title}</strong>
                                        <span>Score {service.matchScore}</span>
                                      </div>
                                      <p>
                                        {service.description ?? "No extra description."}
                                      </p>
                                      <div className="ai-assist-service-card__meta">
                                        <span>{service.category.name}</span>
                                        <span>{service.provider.displayName}</span>
                                        <span>
                                          {result.estimate.currency} {service.basePrice}
                                        </span>
                                      </div>
                                      <div className="ai-assist-service-card__actions">
                                        <Link
                                          className="button button--ghost"
                                          to={`${routePaths.services}/${service.id}`}
                                        >
                                          Open service
                                        </Link>
                                      </div>
                                    </article>
                                  ))}
                                </div>
                              )}
                            </div>
                          </div>
                        ) : null}
                      </article>
                    );
                  })}

                  {isSubmitting ? (
                    <div className="ai-assist-loading">Analyzing your request...</div>
                  ) : null}
                </div>
              )}
            </div>

            <aside className="ai-assist-composer-card">
              <h2>Describe the issue</h2>
              <form className="ai-assist-form" noValidate onSubmit={handleSubmit}>
                <label className="auth-form__field">
                  <span>Repair details</span>
                  <textarea
                    ref={descriptionInput}
                    className="auth-form__input ai-assist-form__textarea"
                    placeholder="Example: Lavamani i kuzhines po pikon prej gypit dhe ka ere."
                    rows={6}
                    value={problemDescription}
                    onChange={(event) => setProblemDescription(event.target.value)}
                  />
                </label>

                <div className="ai-assist-form__row">
                  <label className="auth-form__field">
                    <span>Budget (optional)</span>
                    <input
                      className="auth-form__input"
                      min="0"
                      placeholder="e.g. 120"
                      type="number"
                      value={budgetHint}
                      onChange={(event) => setBudgetHint(event.target.value)}
                    />
                  </label>

                  <label className="auth-form__field">
                    <span>Currency</span>
                    <input
                      className="auth-form__input"
                      maxLength={10}
                      value={currency}
                      onChange={(event) => setCurrency(event.target.value.toUpperCase())}
                    />
                  </label>
                </div>

                <label className="auth-form__field">
                  <span>Recommended services count</span>
                  <input
                    className="auth-form__input"
                    max={10}
                    min={1}
                    type="number"
                    value={maxServices}
                    onChange={(event) =>
                      setMaxServices(
                        Math.max(1, Math.min(10, Number(event.target.value) || 1)),
                      )
                    }
                  />
                </label>

                <button className="button" disabled={!canSubmit} type="submit">
                  {isSubmitting ? "Analyzing..." : "Analyze with AI"}
                </button>

                {errorMessage ? (
                  <p role="alert" className="auth-form__error">
                    {errorMessage}
                  </p>
                ) : null}
              </form>
            </aside>
          </div>
        </div>
      </section>
    </ClientLayout>
  );
};
