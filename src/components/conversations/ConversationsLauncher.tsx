import { useAuth } from "@/contexts/useAuth";
import { conversationService } from "@/services/conversation.service";
import type {
  ConversationListItem,
  ConversationMessage,
} from "@/types/conversation.types";
import {
  type FormEvent,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

type LastSeenMessages = Record<string, number>;

const getConversationTitle = (
  conversation: ConversationListItem,
  role?: string,
) => {
  if (role === "provider") {
    return conversation.clientUser?.fullName ?? "Client conversation";
  }

  return conversation.provider?.displayName ?? "Provider conversation";
};

const getConversationSubtitle = (
  conversation: ConversationListItem,
  role?: string,
) => {
  if (role === "provider") {
    return conversation.clientUser?.email ?? "Client inquiry";
  }

  return conversation.provider?.description ?? "Provider conversation";
};

const formatMessageTime = (value: string) =>
  new Intl.DateTimeFormat("en", {
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(value));

const getLastSeenStorageKey = (userId: number) =>
  `quickfix:lastSeenConversationMessages:${userId}`;

const loadLastSeenMessages = (userId: number): LastSeenMessages => {
  const storedValue = localStorage.getItem(getLastSeenStorageKey(userId));

  if (!storedValue) {
    return {};
  }

  try {
    const parsedValue = JSON.parse(storedValue) as unknown;

    if (typeof parsedValue !== "object" || parsedValue === null) {
      return {};
    }

    return parsedValue as LastSeenMessages;
  } catch {
    localStorage.removeItem(getLastSeenStorageKey(userId));
    return {};
  }
};

const saveLastSeenMessages = (userId: number, lastSeenMessages: LastSeenMessages) => {
  localStorage.setItem(
    getLastSeenStorageKey(userId),
    JSON.stringify(lastSeenMessages),
  );
};

const getLatestRemoteMessage = (
  messages: ConversationMessage[],
  userId: number,
): ConversationMessage | null => {
  for (let index = messages.length - 1; index >= 0; index -= 1) {
    if (messages[index].senderUserId !== userId) {
      return messages[index];
    }
  }

  return null;
};

const playMessageNotificationSound = () => {
  const AudioContextConstructor =
    window.AudioContext || window.webkitAudioContext;

  if (!AudioContextConstructor) {
    return;
  }

  const audioContext = new AudioContextConstructor();
  const oscillator = audioContext.createOscillator();
  const gain = audioContext.createGain();
  const now = audioContext.currentTime;

  oscillator.type = "sine";
  oscillator.frequency.setValueAtTime(720, now);
  oscillator.frequency.exponentialRampToValueAtTime(920, now + 0.08);

  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(0.08, now + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.18);

  oscillator.connect(gain);
  gain.connect(audioContext.destination);
  oscillator.start(now);
  oscillator.stop(now + 0.2);

  window.setTimeout(() => {
    void audioContext.close();
  }, 260);
};

declare global {
  interface Window {
    webkitAudioContext?: typeof AudioContext;
  }
}

type OpenConversationEvent = CustomEvent<{
  conversation?: ConversationListItem;
}>;

export const ConversationsLauncher = () => {
  const { user } = useAuth();
  const [isOpen, setIsOpen] = useState(false);
  const [isExpanded, setIsExpanded] = useState(false);
  const [conversations, setConversations] = useState<ConversationListItem[]>([]);
  const [activeConversation, setActiveConversation] =
    useState<ConversationListItem | null>(null);
  const [messages, setMessages] = useState<ConversationMessage[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isMessagesLoading, setIsMessagesLoading] = useState(false);
  const [isSending, setIsSending] = useState(false);
  const [messageError, setMessageError] = useState<string | null>(null);
  const [draftMessage, setDraftMessage] = useState("");
  const [unreadConversationIds, setUnreadConversationIds] = useState<Set<number>>(
    () => new Set(),
  );
  const trigger = useRef<HTMLButtonElement>(null);
  const closeButton = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!isOpen) return;
    closeButton.current?.focus();
    const dismiss = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setIsOpen(false);
        setIsExpanded(false);
        trigger.current?.focus();
      }
    };
    document.addEventListener("keydown", dismiss);
    return () => document.removeEventListener("keydown", dismiss);
  }, [isOpen]);

  const threadRef = useRef<HTMLDivElement | null>(null);
  const hasLoadedUnreadStateRef = useRef(false);
  const unreadConversationIdsRef = useRef<Set<number>>(new Set());
  const latestRemoteMessageIdsRef = useRef<Record<number, number>>({});

  const canUseInbox =
    Boolean(user) && (user?.role === "client" || user?.role === "provider");

  useEffect(() => {
    if (user?.role === "client" || user?.role === "provider") {
      return;
    }

    setIsOpen(false);
    setIsExpanded(false);
    setConversations([]);
    setActiveConversation(null);
    setMessages([]);
    setMessageError(null);
    setDraftMessage("");
    setUnreadConversationIds(new Set());
    unreadConversationIdsRef.current = new Set();
    latestRemoteMessageIdsRef.current = {};
    hasLoadedUnreadStateRef.current = false;
  }, [user]);

  const sortedConversations = useMemo(
    () =>
      [...conversations].sort(
        (first, second) =>
          new Date(second.createdAt).getTime() - new Date(first.createdAt).getTime(),
      ),
    [conversations],
  );

  const markConversationAsRead = useCallback(
    (conversationId: number, conversationMessages: ConversationMessage[]) => {
      if (!user) {
        return;
      }

      const latestRemoteMessage = getLatestRemoteMessage(
        conversationMessages,
        user.id,
      );

      if (!latestRemoteMessage) {
        return;
      }

      const lastSeenMessages = loadLastSeenMessages(user.id);
      lastSeenMessages[String(conversationId)] = latestRemoteMessage.id;
      saveLastSeenMessages(user.id, lastSeenMessages);

      setUnreadConversationIds((currentIds) => {
        if (!currentIds.has(conversationId)) {
          return currentIds;
        }

        const nextIds = new Set(currentIds);
        nextIds.delete(conversationId);
        unreadConversationIdsRef.current = nextIds;
        return nextIds;
      });
    },
    [user],
  );

  useEffect(() => {
    if (!canUseInbox || !user) {
      return;
    }

    let isMounted = true;

    const refreshUnreadState = async () => {
      try {
        const conversationsResponse = await conversationService.getMyConversations();

        if (!isMounted) {
          return;
        }

        setConversations(conversationsResponse.conversations);

        const lastSeenMessages = loadLastSeenMessages(user.id);
        const latestRemoteMessages = await Promise.all(
          conversationsResponse.conversations.map(async (conversation) => {
            const messagesResponse =
              await conversationService.getConversationMessages(conversation.id);

            return {
              conversationId: conversation.id,
              message: getLatestRemoteMessage(messagesResponse.messages, user.id),
              messages: messagesResponse.messages,
            };
          }),
        );

        if (!isMounted) {
          return;
        }

        const nextUnreadIds = new Set<number>();

        latestRemoteMessages.forEach(({ conversationId, message, messages }) => {
          if (!message) {
            return;
          }

          if (isOpen && activeConversation?.id === conversationId) {
            lastSeenMessages[String(conversationId)] = message.id;
            setMessages(messages);
            return;
          }

          const lastSeenMessageId = lastSeenMessages[String(conversationId)] ?? 0;

          if (message.id > lastSeenMessageId) {
            nextUnreadIds.add(conversationId);
          }
        });

        saveLastSeenMessages(user.id, lastSeenMessages);

        const previousLatestRemoteMessageIds = latestRemoteMessageIdsRef.current;
        const nextLatestRemoteMessageIds: Record<number, number> = {};
        const hasNewRemoteMessage = latestRemoteMessages.some(
          ({ conversationId, message }) => {
            if (!message) {
              return false;
            }

            nextLatestRemoteMessageIds[conversationId] = message.id;

            if (isOpen && activeConversation?.id === conversationId) {
              return false;
            }

            return message.id > (previousLatestRemoteMessageIds[conversationId] ?? 0);
          },
        );

        setUnreadConversationIds(nextUnreadIds);
        unreadConversationIdsRef.current = nextUnreadIds;
        latestRemoteMessageIdsRef.current = nextLatestRemoteMessageIds;

        if (hasLoadedUnreadStateRef.current && hasNewRemoteMessage) {
          try {
            playMessageNotificationSound();
          } catch {
            // Browsers may block audio before the user interacts with the page.
          }
        }

        hasLoadedUnreadStateRef.current = true;
      } catch {
        if (!hasLoadedUnreadStateRef.current) {
          hasLoadedUnreadStateRef.current = true;
        }
      }
    };

    void refreshUnreadState();
    const pollingId = window.setInterval(() => {
      void refreshUnreadState();
    }, 4000);

    return () => {
      isMounted = false;
      window.clearInterval(pollingId);
    };
  }, [activeConversation, canUseInbox, isOpen, user]);

  useEffect(() => {
    if (!canUseInbox || !isOpen) {
      return;
    }

    let isMounted = true;

    const loadConversations = async () => {
      try {
        setIsLoading(true);
        const response = await conversationService.getMyConversations();

        if (isMounted) {
          setConversations(response.conversations);
          setActiveConversation((currentConversation) => {
            if (currentConversation) {
              return currentConversation;
            }

            return response.conversations[0] ?? null;
          });
        }
      } catch {
        if (isMounted) {
          setConversations([]);
        }
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    };

    void loadConversations();

    return () => {
      isMounted = false;
    };
  }, [canUseInbox, isOpen]);

  useEffect(() => {
    if (!canUseInbox || !isOpen || !activeConversation) {
      setMessages([]);
      return;
    }

    let isMounted = true;

    const loadMessages = async (showLoading: boolean) => {
      try {
        if (showLoading) {
          setIsMessagesLoading(true);
        }

        const response = await conversationService.getConversationMessages(
          activeConversation.id,
        );

        if (isMounted) {
          setMessages(response.messages);
          setMessageError(null);
          markConversationAsRead(activeConversation.id, response.messages);
        }
      } catch (error) {
        if (isMounted) {
          setMessageError(
            error instanceof Error ? error.message : "Messages could not be loaded.",
          );
        }
      } finally {
        if (isMounted && showLoading) {
          setIsMessagesLoading(false);
        }
      }
    };

    void loadMessages(true);
    const pollingId = window.setInterval(() => {
      void loadMessages(false);
    }, 5000);

    return () => {
      isMounted = false;
      window.clearInterval(pollingId);
    };
  }, [activeConversation, canUseInbox, isOpen, markConversationAsRead]);

  useEffect(() => {
    const thread = threadRef.current;

    if (!thread) {
      return;
    }

    thread.scrollTop = thread.scrollHeight;
  }, [messages, activeConversation]);

  useEffect(() => {
    const handleOpenConversation = (event: Event) => {
      const conversation = (event as OpenConversationEvent).detail?.conversation;

      setIsOpen(true);
      setIsExpanded(true);

      if (conversation) {
        setActiveConversation(conversation);
        setConversations((currentConversations) => {
          const exists = currentConversations.some(
            (currentConversation) => currentConversation.id === conversation.id,
          );

          if (exists) {
            return currentConversations.map((currentConversation) =>
              currentConversation.id === conversation.id
                ? conversation
                : currentConversation,
            );
          }

          return [conversation, ...currentConversations];
        });
      }
    };

    window.addEventListener("quickfix:open-conversation", handleOpenConversation);

    return () => {
      window.removeEventListener(
        "quickfix:open-conversation",
        handleOpenConversation,
      );
    };
  }, []);

  const handleComposerSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (!activeConversation) {
      return;
    }

    const content = draftMessage.trim();

    if (!content || isSending) {
      return;
    }

    try {
      setIsSending(true);
      setMessageError(null);

      const response = await conversationService.sendConversationMessage(
        activeConversation.id,
        { content },
      );

      setMessages((currentMessages) => [...currentMessages, response.message]);
      setDraftMessage("");
    } catch (error) {
      setMessageError(
        error instanceof Error ? error.message : "Message could not be sent.",
      );
    } finally {
      setIsSending(false);
    }
  };

  if (!canUseInbox) {
    return null;
  }

  return (
    <aside
      className={`conversation-launcher ${
        isExpanded ? "conversation-launcher--expanded" : ""
      }`}
      aria-label="Conversation inbox"
    >
      {isOpen ? (
        <div className="conversation-launcher__panel">
          <div className="conversation-launcher__header">
            <div className="conversation-launcher__title">
              <span className="conversation-launcher__brand" aria-hidden="true">Q</span>

              <div>
                <strong>
                  {activeConversation
                    ? getConversationTitle(activeConversation, user?.role)
                    : "QuickFix Messages"}
                </strong>
                <span>
                  {activeConversation
                    ? getConversationSubtitle(activeConversation, user?.role)
                    : `${conversations.length} conversation(s)`}
                </span>
              </div>
            </div>
            <div className="conversation-launcher__controls">
              <button
                aria-label={
                  isExpanded ? "Shrink conversations panel" : "Expand conversations panel"
                }
                className="conversation-launcher__icon-button"
                type="button"
                onClick={() => setIsExpanded((currentValue) => !currentValue)}
              >
                {isExpanded ? "_" : "+"}
              </button>
              <button
                ref={closeButton}
                aria-label="Close conversations"
                className="conversation-launcher__icon-button"
                type="button"
                onClick={() => {
                  trigger.current?.focus();
                  setIsOpen(false);
                  setIsExpanded(false);
                }}
              >
                x
              </button>
            </div>
          </div>

          <div className="conversation-launcher__body">
            <div className="conversation-launcher__rail">
              {isLoading ? <p>Loading conversations...</p> : null}

              {!isLoading && sortedConversations.length === 0 ? (
                <p>No conversations yet. Start one from a service card.</p>
              ) : null}

              {!isLoading
                ? sortedConversations.map((conversation) => (
                    <button
                      key={conversation.id}
                      className={`conversation-launcher__item ${
                        activeConversation?.id === conversation.id ? "is-active" : ""
                      } ${
                        unreadConversationIds.has(conversation.id) ? "has-unread" : ""
                      }`}
                      type="button"
                      onClick={() => {
                        setActiveConversation(conversation);
                      }}
                    >
                      <span className="conversation-launcher__avatar">
                        {getConversationTitle(conversation, user?.role).slice(0, 1)}
                      </span>
                      <span>
                        <strong>{getConversationTitle(conversation, user?.role)}</strong>
                        <small>Conversation #{conversation.id}</small>
                      </span>
                    </button>
                  ))
                : null}
            </div>

            <div className="conversation-launcher__chat">
              {activeConversation ? (
                <>
                  <div ref={threadRef} className="conversation-launcher__thread">
                    {isMessagesLoading ? (
                      <div className="conversation-launcher__system">
                        Loading messages...
                      </div>
                    ) : null}

                    {messageError ? (
                      <div className="conversation-launcher__system conversation-launcher__system--error">
                        {messageError}
                      </div>
                    ) : null}

                    {!isMessagesLoading && messages.length === 0 ? (
                      <div className="conversation-launcher__system">
                        No messages yet. Send the first note below.
                      </div>
                    ) : null}

                    {messages.map((message) => {
                      const isLocalMessage = message.senderUserId === user?.id;

                      return (
                        <div
                          key={message.id}
                          className={`conversation-launcher__message-row ${
                            isLocalMessage
                              ? "conversation-launcher__message-row--local"
                              : ""
                          }`}
                        >
                          <div
                            className={`conversation-launcher__bubble ${
                              isLocalMessage
                                ? "conversation-launcher__bubble--local"
                                : "conversation-launcher__bubble--remote"
                            }`}
                          >
                            <span>{message.content}</span>
                            <small>{formatMessageTime(message.sentAt)}</small>
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  <form
                    className="conversation-launcher__composer"
                    onSubmit={handleComposerSubmit}
                  >
                    <input
                      aria-label="Message text"
                      placeholder="Write a message..."
                      type="text"
                      value={draftMessage}
                      onChange={(event) => setDraftMessage(event.target.value)}
                    />
                    <button disabled={!draftMessage.trim() || isSending} type="submit">
                      {isSending ? "Sending" : "Send"}
                    </button>
                  </form>
                </>
              ) : (
                <div className="conversation-launcher__empty-chat">
                  <strong>Select a conversation</strong>
                  <span>Choose a conversation to see its messages.</span>
                </div>
              )}
            </div>
          </div>
        </div>
      ) : null}

      <button
        ref={trigger}
        aria-expanded={isOpen}
        aria-label={isOpen ? "Hide conversations" : "Open conversations"}
        className="conversation-launcher__button"
        type="button"
        onClick={() => setIsOpen((currentValue) => !currentValue)}
      >
        <span className="conversation-launcher__mark">QF</span>
        <span>Messages</span>
        {unreadConversationIds.size > 0 ? (
          <span
            aria-label={`${unreadConversationIds.size} unread conversation(s)`}
            className="conversation-launcher__unread-badge"
          >
            {unreadConversationIds.size}
          </span>
        ) : null}
      </button>
    </aside>
  );
};
