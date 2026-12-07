"use client";

import { forwardRef, useEffect, useImperativeHandle, useRef } from "react";

declare global {
  interface Window {
    turnstile?: {
      render: (
        container: HTMLElement,
        options: {
          sitekey: string;
          theme?: "light" | "dark" | "auto";
          execution?: "render" | "execute";
          appearance?: "always" | "execute" | "interaction-only";
          callback?: (token: string) => void;
          "expired-callback"?: () => void;
          "error-callback"?: () => void;
        }
      ) => string;
      execute: (containerOrWidgetId: HTMLElement | string) => void;
      reset: (widgetId?: string) => void;
      remove: (widgetId?: string) => void;
    };
  }
}

export interface TurnstileHandle {
  execute: () => Promise<string>;
}

interface TurnstileWidgetProps {
  siteKey: string;
}

const SCRIPT_ID = "cf-turnstile-script";
const SCRIPT_LOAD_TIMEOUT_MS = 8_000;
const EXECUTE_TIMEOUT_MS = 10_000;

/**
 * On-demand Cloudflare Turnstile widget (`execution: "execute"`, `appearance: "interaction-only"`).
 * Never runs on page load or theme toggle — executes strictly when the user triggers Unfurl.
 */
export const TurnstileWidget = forwardRef<TurnstileHandle, TurnstileWidgetProps>(
  function TurnstileWidget({ siteKey }, ref) {
    const containerRef = useRef<HTMLDivElement | null>(null);
    const widgetIdRef = useRef<string | null>(null);
    const hasExecutedRef = useRef(false);
    const pendingRef = useRef<{
      resolve: (token: string) => void;
      reject: (err: Error) => void;
      timer: number;
    } | null>(null);

    const clearPending = (err?: Error) => {
      if (!pendingRef.current) return;
      const current = pendingRef.current;
      pendingRef.current = null;
      window.clearTimeout(current.timer);
      if (err) current.reject(err);
    };

    const ensureScriptAndWidget = (): Promise<string> => {
      return new Promise((resolve, reject) => {
        if (!siteKey || !containerRef.current) {
          reject(new Error("Turnstile is not configured."));
          return;
        }

        const mountWidget = () => {
          if (!containerRef.current || !window.turnstile) {
            reject(new Error("Human verification could not load."));
            return;
          }
          if (widgetIdRef.current) {
            resolve(widgetIdRef.current);
            return;
          }
          hasExecutedRef.current = false;
          widgetIdRef.current = window.turnstile.render(containerRef.current, {
            sitekey: siteKey,
            theme: "auto",
            execution: "execute",
            appearance: "interaction-only",
            callback: (token) => {
              if (!pendingRef.current) return;
              const current = pendingRef.current;
              pendingRef.current = null;
              window.clearTimeout(current.timer);
              current.resolve(token);
            },
            "expired-callback": () => {
              clearPending(new Error("Human verification expired. Please try again."));
            },
            "error-callback": () => {
              clearPending(
                new Error(
                  "Human verification failed (it may be blocked by an ad-blocker). Allow Cloudflare Turnstile and try again."
                )
              );
            },
          });
          resolve(widgetIdRef.current);
        };

        if (window.turnstile) {
          mountWidget();
          return;
        }

        let script = document.getElementById(SCRIPT_ID) as HTMLScriptElement | null;
        if (!script) {
          script = document.createElement("script");
          script.id = SCRIPT_ID;
          script.src = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
          script.async = true;
          script.defer = true;
          document.head.appendChild(script);
        }

        let settled = false;
        const cleanupListeners = () => {
          window.clearTimeout(loadTimer);
          script?.removeEventListener("load", onLoad);
          script?.removeEventListener("error", onError);
        };

        const onLoad = () => {
          if (settled) return;
          settled = true;
          cleanupListeners();
          mountWidget();
        };

        const onError = () => {
          if (settled) return;
          settled = true;
          cleanupListeners();
          script?.remove();
          reject(
            new Error(
              "Human verification could not load (it may be blocked by an ad-blocker). Allow Cloudflare Turnstile and try again."
            )
          );
        };

        const loadTimer = window.setTimeout(() => {
          if (settled) return;
          settled = true;
          cleanupListeners();
          script?.remove();
          reject(
            new Error(
              "Human verification timed out while loading. Allow Cloudflare Turnstile and try again."
            )
          );
        }, SCRIPT_LOAD_TIMEOUT_MS);

        script.addEventListener("load", onLoad);
        script.addEventListener("error", onError);
      });
    };

    useImperativeHandle(ref, () => ({
      async execute(): Promise<string> {
        const widgetId = await ensureScriptAndWidget();
        clearPending(new Error("Verification superseded by a newer request."));

        return new Promise<string>((resolve, reject) => {
          const timer = window.setTimeout(() => {
            clearPending(
              new Error(
                "Human verification timed out (it may be blocked by an ad-blocker). Allow Cloudflare Turnstile and try again."
              )
            );
          }, EXECUTE_TIMEOUT_MS);

          pendingRef.current = { resolve, reject, timer };
          try {
            if (hasExecutedRef.current) {
              window.turnstile?.reset(widgetId);
            }
            hasExecutedRef.current = true;
            window.turnstile?.execute(widgetId);
          } catch {
            clearPending(new Error("Failed to start human verification. Please try again."));
          }
        });
      },
    }));

    useEffect(() => {
      return () => {
        clearPending(new Error("Verification cancelled."));
        if (widgetIdRef.current && window.turnstile) {
          window.turnstile.remove(widgetIdRef.current);
          widgetIdRef.current = null;
          hasExecutedRef.current = false;
        }
      };
    }, []);

    if (!siteKey) return null;

    return (
      <div className="mt-2 flex justify-center">
        <div ref={containerRef} />
      </div>
    );
  }
);
