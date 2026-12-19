import { type FormEvent, useEffect, useState } from "react";
import { Plus, X } from "lucide-react";
import { CardSkeleton } from "@/components/Skeleton";
import { useToast, getErrorMessage } from "@/components/Toast";
import type { MailAccount, MailRoute } from "@/lib/api";
import {
  useDeleteMailAccountMutation,
  useGetMailSettingsQuery,
  useSaveMailAccountMutation,
  useSaveMailRouteMutation,
  useTestMailAccountMutation,
} from "@/store/adminApi";
import { useAuth } from "@/store/useAuth";

const inputCls = "mt-1 w-full rounded-lg border border-line bg-white px-3 py-2 text-sm";
const primaryCls = "rounded-lg bg-brand px-4 py-2 text-sm font-semibold text-white disabled:opacity-50";
const secondaryCls = "rounded-lg border border-line bg-white px-4 py-2 text-sm font-semibold text-navy disabled:opacity-50";

/** The mailboxes Power Line sends from, and for each kind of email who sends it and who is alerted. */
export default function EmailSettingsPage() {
  const { data, isLoading, error } = useGetMailSettingsQuery();
  const [editing, setEditing] = useState<MailAccount | "new" | null>(null);

  if (isLoading) return <CardSkeleton count={3} />;
  if (!data)
    return <p className="text-sm text-sale">{getErrorMessage(error, "Could not load the email settings.")}</p>;

  return (
    <div className="max-w-5xl space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-navy">Email settings</h1>
        <p className="mt-1 text-sm text-muted">
          The mailboxes the store sends from, and who gets an alert for new quotes, returns, orders and messages.
        </p>
      </div>

      <section className="rounded-2xl bg-white ring-1 ring-line">
        <div className="flex flex-wrap items-center justify-between gap-3 p-5">
          <div>
            <h2 className="font-bold text-navy">Mailboxes</h2>
            <p className="text-sm text-muted">
              Add a mailbox's password so emails come from your own address. One with a password is enough to start.
            </p>
          </div>
          <button type="button" className={`${primaryCls} inline-flex items-center gap-2`} onClick={() => setEditing("new")}>
            <Plus size={16} /> Add mailbox
          </button>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-page text-left text-muted">
              <tr>
                <th className="px-5 py-3">Email</th>
                <th className="px-5 py-3">Password</th>
                <th className="px-5 py-3">Last check</th>
                <th className="px-5 py-3" />
              </tr>
            </thead>
            <tbody>
              {data.accounts.map((account) => (
                <tr key={account.email} className="border-t border-line">
                  <td className="px-5 py-3">
                    <p className="font-semibold text-navy">{account.email}</p>
                    <p className="text-xs text-muted">{account.fromName}</p>
                  </td>
                  <td className="px-5 py-3">
                    {account.hasPassword ? (
                      <span className="font-semibold text-green-700">Saved</span>
                    ) : (
                      <span className="text-muted">Not added</span>
                    )}
                  </td>
                  <td className="px-5 py-3">
                    {!account.lastTestAt ? (
                      <span className="text-muted">Not tested</span>
                    ) : account.lastTestOk ? (
                      <span className="text-green-700">Works, {new Date(account.lastTestAt).toLocaleString()}</span>
                    ) : (
                      <span className="text-sale">Failed, {new Date(account.lastTestAt).toLocaleString()}</span>
                    )}
                  </td>
                  <td className="px-5 py-3 text-right">
                    <button type="button" className="font-semibold text-brand" onClick={() => setEditing(account)}>
                      {account.hasPassword ? "Edit / test" : "Add password"}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="space-y-4">
        <div>
          <h2 className="font-bold text-navy">Which email goes where</h2>
          <p className="text-sm text-muted">
            If the chosen mailbox has no password or its login fails, the email still goes out through another mailbox.
          </p>
        </div>
        {data.routes.map((route) => (
          <RouteCard key={route.key} route={route} accounts={data.accounts} />
        ))}
      </section>

      {editing ? (
        <AccountDialog account={editing === "new" ? null : editing} onClose={() => setEditing(null)} />
      ) : null}
    </div>
  );
}

function RouteCard({ route, accounts }: { route: MailRoute; accounts: MailAccount[] }) {
  const { toast } = useToast();
  const [save, { isLoading }] = useSaveMailRouteMutation();
  const [fromEmail, setFromEmail] = useState(route.fromEmail);
  const [to, setTo] = useState(route.to.join(", "));
  useEffect(() => {
    setFromEmail(route.fromEmail);
    setTo(route.to.join(", "));
  }, [route]);
  const changed = fromEmail !== route.fromEmail || to !== route.to.join(", ");

  async function submit(event: FormEvent) {
    event.preventDefault();
    try {
      await save({ key: route.key, fromEmail, to: to.split(/[,\s;]+/).filter(Boolean) }).unwrap();
      toast("Saved", "success");
    } catch (err) {
      toast(getErrorMessage(err, "Could not save."), "error");
    }
  }

  return (
    <form onSubmit={submit} className="rounded-2xl bg-white p-5 ring-1 ring-line">
      <p className="font-semibold text-navy">{route.label}</p>
      <p className="text-sm text-muted">{route.description}</p>
      <div className="mt-3 grid gap-4 md:grid-cols-2">
        <label className="block text-sm">
          Sent from (customer replies come here too)
          <select className={inputCls} value={fromEmail} onChange={(e) => setFromEmail(e.target.value)}>
            {accounts.map((a) => (
              <option key={a.email} value={a.email}>
                {a.email}
              </option>
            ))}
          </select>
        </label>
        <label className="block text-sm">
          Alert these addresses (separate with commas)
          <textarea rows={2} className={inputCls} value={to} onChange={(e) => setTo(e.target.value)} />
        </label>
      </div>
      <button type="submit" className={`${primaryCls} mt-3`} disabled={!changed || isLoading}>
        {isLoading ? "Saving…" : "Save"}
      </button>
    </form>
  );
}

function AccountDialog({ account, onClose }: { account: MailAccount | null; onClose: () => void }) {
  const { toast } = useToast();
  const { user } = useAuth();
  const [save, { isLoading: saving }] = useSaveMailAccountMutation();
  const [test, { isLoading: testing }] = useTestMailAccountMutation();
  const [remove] = useDeleteMailAccountMutation();
  const [email, setEmail] = useState(account?.email ?? "");
  const [fromName, setFromName] = useState(account?.fromName ?? "Power Line Devices");
  const [username, setUsername] = useState(account && account.username !== account.email ? account.username : "");
  const [password, setPassword] = useState("");
  const [host, setHost] = useState(account?.host ?? "");
  const [port, setPort] = useState(account?.port ?? 465);
  const [testTo, setTestTo] = useState(user?.email ?? "");
  const busy = saving || testing;

  const store = (newPassword: string | null | undefined) =>
    save({ email: email.trim(), fromName, username, host, port, password: newPassword }).unwrap();

  async function run(action: () => Promise<unknown>, done: string, failed: string) {
    try {
      await action();
      toast(done, "success");
      onClose();
    } catch (err) {
      toast(getErrorMessage(err, failed), "error");
    }
  }

  function submit(event: FormEvent) {
    event.preventDefault();
    const button = (event.nativeEvent as SubmitEvent).submitter as HTMLButtonElement | null;
    if (button?.value !== "test") return run(() => store(password || undefined), "Mailbox saved", "Could not save.");
    return run(
      async () => {
        await store(password || undefined);
        await test({ email: email.trim(), to: testTo.trim() }).unwrap();
      },
      testTo.trim() ? `Login works, test email sent to ${testTo.trim()}` : "Login works",
      "The test failed.",
    );
  }

  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-black/40 p-4" onClick={onClose}>
      <form
        role="dialog"
        aria-label={account ? account.email : "Add mailbox"}
        onSubmit={submit}
        onClick={(e) => e.stopPropagation()}
        className="max-h-[90vh] w-full max-w-lg space-y-4 overflow-y-auto rounded-2xl bg-white p-6"
      >
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold text-navy">{account ? account.email : "Add mailbox"}</h2>
          <button type="button" aria-label="Close" onClick={onClose} className="text-muted">
            <X size={20} />
          </button>
        </div>
        {account ? null : (
          <label className="block text-sm">
            Email address
            <input
              type="email"
              required
              className={inputCls}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="info@powerlinedevices.com"
            />
          </label>
        )}
        <label className="block text-sm">
          Password or app password
          <input
            type="password"
            autoComplete="new-password"
            className={inputCls}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder={account?.hasPassword ? "Saved. Leave empty to keep it" : "The password of this mailbox"}
          />
          <span className="mt-1 block text-xs text-muted">
            Hostinger: the mailbox password. Gmail: an app password. It is stored encrypted and never shown again.
          </span>
        </label>
        <label className="block text-sm">
          Sender name
          <input className={inputCls} value={fromName} onChange={(e) => setFromName(e.target.value)} />
        </label>
        <details open={Boolean(account?.host || username)}>
          <summary className="cursor-pointer text-sm font-semibold text-brand">Mail server (usually not needed)</summary>
          <div className="mt-3 grid gap-3 sm:grid-cols-[1fr_6rem]">
            <label className="block text-sm">
              Server
              <input
                className={inputCls}
                value={host}
                onChange={(e) => setHost(e.target.value)}
                placeholder={/@(gmail|googlemail)\.com$/i.test(email) ? "smtp.gmail.com" : "smtp.hostinger.com"}
              />
            </label>
            <label className="block text-sm">
              Port
              <input type="number" className={inputCls} value={port} onChange={(e) => setPort(Number(e.target.value) || 465)} />
            </label>
            <label className="block text-sm sm:col-span-2">
              Login, if it is not the email address
              <input className={inputCls} value={username} onChange={(e) => setUsername(e.target.value)} />
            </label>
          </div>
        </details>
        <label className="block text-sm">
          Send a test email to
          <input type="email" className={inputCls} value={testTo} onChange={(e) => setTestTo(e.target.value)} />
        </label>
        {account?.lastTestOk === false && account.lastError ? (
          <p className="break-words rounded-lg bg-red-50 p-3 text-xs text-sale">Last error: {account.lastError}</p>
        ) : null}
        <div className="flex flex-wrap gap-2">
          <button type="submit" value="save" className={primaryCls} disabled={busy}>
            {saving ? "Saving…" : "Save"}
          </button>
          <button
            type="submit"
            value="test"
            className={secondaryCls}
            disabled={busy || (!password && !account?.hasPassword)}
          >
            {testing ? "Testing…" : "Save and test"}
          </button>
        </div>
        {account?.id ? (
          <div className="flex gap-4 border-t border-line pt-3 text-sm">
            {account.hasPassword ? (
              <button
                type="button"
                className="text-muted"
                disabled={busy}
                onClick={() => run(() => store(null), "Password removed", "Could not remove the password.")}
              >
                Remove password
              </button>
            ) : null}
            <button
              type="button"
              className="text-sale"
              disabled={busy}
              onClick={() => {
                if (confirm(`Remove ${account.email} from this list?`))
                  void run(() => remove(account.email).unwrap(), "Mailbox removed", "Could not remove it.");
              }}
            >
              Remove mailbox
            </button>
          </div>
        ) : null}
      </form>
    </div>
  );
}
