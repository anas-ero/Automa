import { useState } from "react";
import { Link } from "react-router-dom";
import { AlertCircle, ExternalLink, Unlink } from "lucide-react";
import { useApp } from "../context/AppContext.jsx";
import { INTEGRATION_META } from "../data/workflowCatalog.js";
import { integrationService } from "../services/integrationService.js";
import { formatRelativeTime } from "../utils/formatters.js";
import { Button } from "../components/common/Button.jsx";
import { ConfirmDialog } from "../components/common/ConfirmDialog.jsx";
import { IntegrationIcon } from "../components/common/IntegrationIcon.jsx";
import { Modal } from "../components/common/Modal.jsx";
import { StatusIndicator } from "../components/common/StatusIndicator.jsx";
import { useEffect } from "react";
import { supabase } from "../lib/supabaseClient.js";
export default function IntegrationsPage() {
  const { integrations, saveIntegrationConfig, disconnectIntegration } =
    useApp();
  const [selected, setSelected] = useState(null);
  const [formValues, setFormValues] = useState({});
  const [formError, setFormError] = useState("");
  const [pendingDisconnect, setPendingDisconnect] = useState(null);
  const [gmailConnection, setGmailConnection] = useState({
    loading: true,
    connected: false,
    accountEmail: null,
  });

  const [gmailError, setGmailError] = useState("");
  const [gmailConnecting, setGmailConnecting] = useState(false);
  const checkGmailConnection = async () => {
    if (!supabase) {
      setGmailConnection({
        loading: false,
        connected: false,
        accountEmail: null,
      });
      return;
    }

    try {
      setGmailConnection((previous) => ({
        ...previous,
        loading: true,
      }));

      const { data, error } = await supabase.functions.invoke(
        "google-gmail-status",
      );

      if (error) throw error;

      const result = typeof data === "string" ? JSON.parse(data) : data;

      console.log("GMAIL STATUS:", result);

      setGmailConnection({
        loading: false,
        connected: result?.connected === true,
        accountEmail: result?.accountEmail || null,
      });
    } catch (error) {
      console.error("Gmail status check failed:", error);

      setGmailConnection({
        loading: false,
        connected: false,
        accountEmail: null,
      });
    }
  };

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);

    const gmailResult = params.get("gmail");
    const reason = params.get("reason");

    if (gmailResult === "error") {
      setGmailError(reason || "Gmail authorization failed.");
    }

    if (gmailResult) {
      window.history.replaceState({}, "", window.location.pathname);
    }

    checkGmailConnection();

    const handleFocus = () => {
      checkGmailConnection();
    };

    window.addEventListener("focus", handleFocus);

    return () => {
      window.removeEventListener("focus", handleFocus);
    };
  }, []);

  const connectGmail = async () => {
    if (!supabase) {
      setGmailError("Supabase is not configured.");
      return;
    }

    setGmailConnecting(true);
    setGmailError("");

    const { data, error } =
      await supabase.functions.invoke("google-oauth-start");

    if (error) throw error;

    // Convert response to an object if Supabase returned a string
    const result = typeof data === "string" ? JSON.parse(data) : data;

    console.log("GOOGLE OAUTH RESULT:", result);

    if (!result?.authorizationUrl) {
      throw new Error(
        result?.error || "Google authorization URL was not returned.",
      );
    }

    window.location.assign(result.authorizationUrl);
  };

  const openModal = (integration) => {
    setSelected(integration);
    setFormValues({ ...(integration.config || {}) });
    setFormError("");
  };

  const handleSave = (event) => {
    event.preventDefault();
    if (!selected) return;

    const validationError = integrationService.validateConfig(
      selected.provider,
      formValues,
    );
    if (validationError) {
      setFormError(validationError);
      return;
    }

    const accountLabel =
      selected.provider === "webhooks"
        ? new URL(formValues.endpointUrl.trim()).hostname
        : selected.provider === "telegram"
          ? formValues.chatId.trim()
          : formValues.accountHint?.trim() || null;

    saveIntegrationConfig(selected.provider, formValues, accountLabel);
    setSelected(null);
  };

  const meta = selected ? INTEGRATION_META[selected.provider] : null;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="font-display text-2xl font-semibold tracking-tight text-zinc-900 dark:text-zinc-100">
            Integrations
          </h2>
          <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
            Connect external tools used by your workflows. Connection status is
            never simulated—OAuth apps remain disconnected until authorized by a
            backend server.
          </p>
        </div>
        <Link
          to="/help"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-[#8B5CF6] hover:text-violet-400 whitespace-nowrap"
        >
          OAuth setup guide
          <ExternalLink className="h-3.5 w-3.5" />
        </Link>
      </div>
      {gmailError && (
        <div className="rounded-lg border border-rose-500/30 bg-rose-500/10 p-3 text-sm text-rose-500">
          {gmailError}
        </div>
      )}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
        {integrations.map((item) => {
          const isOAuth = item.authType === "oauth";

          const isGmail = item.provider === "gmail";

          const currentStatus = isGmail
            ? gmailConnection.connected
              ? "connected"
              : "not_connected"
            : item.status;

          const currentAccountLabel = isGmail
            ? gmailConnection.accountEmail
            : item.accountLabel;
          const hasSavedConfig = isGmail
            ? gmailConnection.connected
            : Boolean(item.config && Object.keys(item.config).length > 0);

          return (
            <article
              key={item.id}
              className="flex flex-col justify-between rounded-xl border border-zinc-200 bg-white p-5 dark:border-[#27272A] dark:bg-[#18181B]"
            >
              <div>
                <div className="flex items-start justify-between gap-3">
                  <IntegrationIcon provider={item.provider} size="lg" />
                  <StatusIndicator status={currentStatus} />
                </div>

                <h3 className="mt-4 font-display text-base font-semibold text-zinc-900 dark:text-zinc-100">
                  {item.displayName}
                </h3>

                <p className="mt-0.5 text-xs text-zinc-500 dark:text-zinc-400">
                  {item.category} ·{" "}
                  {isOAuth
                    ? "OAuth 2.0"
                    : item.authType === "webhook"
                      ? "HTTPS Webhook"
                      : "Bot Token"}
                </p>

                <p className="mt-2.5 text-sm leading-relaxed text-zinc-500 dark:text-zinc-400">
                  {item.description}
                </p>

                {(currentAccountLabel || item.lastCheckedAt) && (
                  <p className="mt-3 text-xs text-zinc-500 dark:text-zinc-400">
                    {currentAccountLabel && (
                      <span className="font-mono">{currentAccountLabel}</span>
                    )}
                    {item.lastCheckedAt && (
                      <span>
                        Updated {formatRelativeTime(item.lastCheckedAt)}
                      </span>
                    )}
                  </p>
                )}

                {isGmail && gmailConnection.loading && (
                  <p className="mt-3 text-xs text-zinc-400">
                    Checking Gmail connection...
                  </p>
                )}
              </div>

              <div className="mt-5 flex items-center justify-between gap-2 border-t border-zinc-200 pt-4 dark:border-[#27272A]">
                <Button
                  size="sm"
                  variant={hasSavedConfig ? "secondary" : "primary"}
                  disabled={isGmail && gmailConnection.loading}
                  onClick={() => {
                    if (isGmail) {
                      connectGmail();
                    } else {
                      openModal(item);
                    }
                  }}
                >
                  {isGmail
                    ? gmailConnection.loading
                      ? "Checking..."
                      : gmailConnection.connected
                        ? "Reconnect"
                        : "Connect"
                    : hasSavedConfig
                      ? "Configure"
                      : "Connect"}
                </Button>

                {hasSavedConfig && !isGmail && (
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => setPendingDisconnect(item)}
                  >
                    <Unlink className="h-3.5 w-3.5" />
                    Disconnect
                  </Button>
                )}
              </div>
            </article>
          );
        })}
      </div>

      <Modal
        open={Boolean(selected)}
        onClose={() => setSelected(null)}
        title={selected ? `Configure ${selected.displayName}` : ""}
        description={
          selected?.authType === "oauth"
            ? "Live OAuth authorization requires a backend callback URI and provider client credentials."
            : "Enter configuration details below. Client-side validation checks format only; live verification runs on your backend."
        }
      >
        {selected && meta && (
          <form onSubmit={handleSave} className="space-y-4">
            {selected.authType === "oauth" && selected.provider !== "gmail" && (
              <div className="rounded-lg border border-amber-500/25 bg-amber-500/8 p-3.5">
                <div className="flex items-start gap-2.5">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-500" />
                  <div className="text-xs leading-relaxed text-amber-800 dark:text-amber-300">
                    <p className="font-medium">OAuth backend not connected</p>
                    <p className="mt-1">
                      FlowKit will not fake a successful OAuth connection.
                      Follow the steps below to wire live {selected.displayName}{" "}
                      authorization, or record a target account reference for
                      planning.
                    </p>
                  </div>
                </div>
              </div>
            )}

            <div className="space-y-2">
              <p className="text-xs font-medium text-zinc-700 dark:text-zinc-300">
                Setup checklist
              </p>
              <ol className="list-decimal space-y-1.5 pl-4 text-xs leading-relaxed text-zinc-500 dark:text-zinc-400">
                {meta.setupSteps.map((step, idx) => (
                  <li key={idx}>{step}</li>
                ))}
              </ol>
            </div>

            {selected.provider === "webhooks" && (
              <div className="space-y-3 border-t border-zinc-200 pt-4 dark:border-[#27272A]">
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-zinc-700 dark:text-zinc-300">
                    Destination webhook URL
                  </label>
                  <input
                    type="url"
                    required
                    value={formValues.endpointUrl || ""}
                    onChange={(e) =>
                      setFormValues((p) => ({
                        ...p,
                        endpointUrl: e.target.value,
                      }))
                    }
                    placeholder="https://hooks.example.com/flowkit"
                    className="w-full rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-2 font-mono text-xs text-zinc-900 focus:border-[#8B5CF6] focus:outline-none dark:border-[#27272A] dark:bg-[#09090B] dark:text-zinc-100"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-zinc-700 dark:text-zinc-300">
                    Signing secret header (optional)
                  </label>
                  <input
                    type="password"
                    value={formValues.signingHeader || ""}
                    onChange={(e) =>
                      setFormValues((p) => ({
                        ...p,
                        signingHeader: e.target.value,
                      }))
                    }
                    placeholder="Stored locally for reference only"
                    className="w-full rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-2 font-mono text-xs text-zinc-900 focus:border-[#8B5CF6] focus:outline-none dark:border-[#27272A] dark:bg-[#09090B] dark:text-zinc-100"
                  />
                </div>
              </div>
            )}

            {selected.provider === "telegram" && (
              <div className="space-y-3 border-t border-zinc-200 pt-4 dark:border-[#27272A]">
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-zinc-700 dark:text-zinc-300">
                    Bot token
                  </label>
                  <input
                    type="password"
                    required
                    value={formValues.botToken || ""}
                    onChange={(e) =>
                      setFormValues((p) => ({ ...p, botToken: e.target.value }))
                    }
                    placeholder="123456789:AAH..."
                    className="w-full rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-2 font-mono text-xs text-zinc-900 focus:border-[#8B5CF6] focus:outline-none dark:border-[#27272A] dark:bg-[#09090B] dark:text-zinc-100"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-zinc-700 dark:text-zinc-300">
                    Target chat ID or channel
                  </label>
                  <input
                    type="text"
                    required
                    value={formValues.chatId || ""}
                    onChange={(e) =>
                      setFormValues((p) => ({ ...p, chatId: e.target.value }))
                    }
                    placeholder="@flowkit_alerts"
                    className="w-full rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-2 font-mono text-xs text-zinc-900 focus:border-[#8B5CF6] focus:outline-none dark:border-[#27272A] dark:bg-[#09090B] dark:text-zinc-100"
                  />
                </div>
              </div>
            )}

            {selected.authType === "oauth" && (
              <div className="border-t border-zinc-200 pt-4 dark:border-[#27272A]">
                <label className="mb-1.5 block text-xs font-medium text-zinc-700 dark:text-zinc-300">
                  Intended account email or workspace label (optional)
                </label>
                <input
                  type="text"
                  value={formValues.accountHint || ""}
                  onChange={(e) =>
                    setFormValues((p) => ({
                      ...p,
                      accountHint: e.target.value,
                    }))
                  }
                  placeholder="ops@company.com"
                  className="w-full rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-2 text-sm text-zinc-900 focus:border-[#8B5CF6] focus:outline-none dark:border-[#27272A] dark:bg-[#09090B] dark:text-zinc-100"
                />
              </div>
            )}

            {formError && (
              <p className="text-xs font-medium text-rose-600 dark:text-rose-400">
                {formError}
              </p>
            )}

            <div className="flex items-center justify-end gap-2.5 pt-2">
              <Button variant="secondary" onClick={() => setSelected(null)}>
                Cancel
              </Button>
              <Button type="submit">
                {selected.authType === "oauth"
                  ? "Save Reference"
                  : "Save Configuration"}
              </Button>
            </div>
          </form>
        )}
      </Modal>

      <ConfirmDialog
        open={Boolean(pendingDisconnect)}
        onClose={() => setPendingDisconnect(null)}
        onConfirm={() =>
          pendingDisconnect && disconnectIntegration(pendingDisconnect.provider)
        }
        title={`Disconnect ${pendingDisconnect?.displayName || "integration"}?`}
        description="This removes the saved local configuration and keeps the integration marked Not connected."
        confirmLabel="Disconnect"
      />
    </div>
  );
}
