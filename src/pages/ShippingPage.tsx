import { type FormEvent, useEffect, useState } from "react";
import { Skeleton } from "@/components/Skeleton";
import { formatMoney } from "@/lib/format";
import { useToast, getErrorMessage } from "@/components/Toast";
import { useGetFedExStatusQuery, useGetSettingsQuery, useUpdateSettingsMutation } from "@/store/adminApi";

export default function ShippingPage() {
  const { toast } = useToast();
  const { data: settings, isLoading } = useGetSettingsQuery();
  const { data: fedexStatus } = useGetFedExStatusQuery();
  const [updateSettings] = useUpdateSettingsMutation();
  const [value, setValue] = useState(199);
  const [saved, setSaved] = useState(199);

  useEffect(() => {
    if (settings?.freeShippingThreshold != null) {
      setValue(settings.freeShippingThreshold);
      setSaved(settings.freeShippingThreshold);
    }
  }, [settings]);

  async function save(event: FormEvent) {
    event.preventDefault();
    try {
      await updateSettings({ freeShippingThreshold: value }).unwrap();
      setSaved(value);
      toast("Shipping rule saved", "success");
    } catch (err) {
      toast(getErrorMessage(err, "Could not save shipping rule."), "error");
    }
  }

  if (isLoading)
    return (
      <div className="max-w-xl">
        <h1 className="text-2xl font-bold text-navy">Shipping</h1>
        <div className="mt-6 rounded-2xl bg-white p-6 ring-1 ring-line">
          <Skeleton className="h-4 w-40" />
          <Skeleton className="mt-3 h-10 w-full" />
          <Skeleton className="mt-4 h-9 w-28" />
        </div>
      </div>
    );

  return (
    <div className="max-w-xl">
      <h1 className="text-2xl font-bold text-navy">Shipping</h1>
      <p className="text-sm text-muted">
        This threshold drives the storefront free-shipping progress bar.
      </p>
      <form onSubmit={save} className="mt-6 rounded-2xl bg-white p-6 ring-1 ring-line">
        <label className="text-sm font-medium">
          Free shipping over
          <input
            type="number"
            className="mt-1 w-full rounded-lg border border-line px-3 py-2"
            value={value}
            onChange={(e) => setValue(Number(e.target.value))}
          />
        </label>
        <p className="mt-2 text-sm text-muted">Current saved value: {formatMoney(saved)}</p>
        <button type="submit" className="mt-4 btn btn-primary">
          Save rule
        </button>
      </form>

      <div className="mt-6 rounded-2xl bg-white p-6 ring-1 ring-line space-y-4">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-bold text-navy">FedEx Live Shipping Rate API (Power Line Devices)</h2>
            <p className="text-xs text-muted">
              Configured independently via <code className="font-mono bg-page px-1 py-0.5 rounded">POWERLINE_FEDEX_*</code> variables
            </p>
          </div>
          <span
            className={`rounded-full px-3 py-1 text-xs font-bold ${
              fedexStatus?.configured
                ? "bg-green-50 text-green-700 border border-green-200"
                : "bg-amber-50 text-amber-800 border border-amber-200"
            }`}
          >
            {fedexStatus?.configured ? `Active (${fedexStatus.environment})` : "Awaiting Keys"}
          </span>
        </div>

        {fedexStatus ? (
          <div className="grid gap-3 sm:grid-cols-2 text-xs">
            <div className="rounded-xl bg-page/60 p-3 border border-line/60">
              <p className="text-muted font-medium">Shipper Origin</p>
              <p className="mt-1 font-semibold text-navy">
                {fedexStatus.shipper.street}
                <br />
                {fedexStatus.shipper.city}, {fedexStatus.shipper.state} {fedexStatus.shipper.postalCode} ({fedexStatus.shipper.countryCode})
              </p>
            </div>
            <div className="rounded-xl bg-page/60 p-3 border border-line/60">
              <p className="text-muted font-medium">FedEx Account & Mode</p>
              <p className="mt-1 font-semibold text-navy font-mono">
                {fedexStatus.accountMasked
                  ? `Account ${fedexStatus.accountMasked}`
                  : fedexStatus.configured
                    ? "Published LIST Rates (No Account #)"
                    : "Not set"}
              </p>
              <p className="mt-0.5 text-muted">
                Mode: <strong className="uppercase text-navy">{fedexStatus.environment}</strong>
              </p>
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
}
