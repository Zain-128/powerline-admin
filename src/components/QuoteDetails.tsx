import type { ReactNode } from "react";
import type { ApiQuote } from "@/lib/api";

const kinds = { rfq: "Quote request", rma: "Return (RMA)", b2b: "B2B / procurement" };

export const receivedAt = (quote: ApiQuote) =>
  quote.createdAt ? new Date(quote.createdAt).toLocaleString() : "—";

function alertText(quote: ApiQuote): ReactNode {
  if (!quote.alertAt) return "No record";
  if (quote.alertSentTo?.length) return `Sent to ${quote.alertSentTo.join(", ")}`;
  return <span className="text-sale">Failed, no email was sent</span>;
}

/** Everything the customer filled in, plus whether the team was emailed about it. */
export default function QuoteDetails({ quote }: { quote: ApiQuote }) {
  const part = quote.partNumber ? ` for ${quote.partNumber}` : "";
  const subject = encodeURIComponent(`Re: your request${part} - Power Line Devices`);
  const fields: [string, ReactNode][] = [
    ["Name", quote.name],
    ["Email", quote.email],
    ["Phone", quote.phone || "Not provided"],
    ["Company", quote.company || "Not provided"],
    ["Part number", quote.partNumber || "Not provided"],
    ["Quantity", quote.quantity ?? "Not provided"],
    ["Target price", quote.targetPrice != null ? `$${quote.targetPrice}` : "Not provided"],
    ["Request type", kinds[quote.kind ?? "rfq"]],
    ["Received", receivedAt(quote)],
    ["Email alert", alertText(quote)],
  ];

  return (
    <div className="space-y-4">
      <dl className="grid gap-x-8 gap-y-3 sm:grid-cols-2 lg:grid-cols-3">
        {fields.map(([label, value]) => (
          <div key={label} className="min-w-0">
            <dt className="text-xs text-muted">{label}</dt>
            <dd className="break-words text-sm font-medium text-navy">{value}</dd>
          </div>
        ))}
      </dl>
      <div>
        <p className="text-xs text-muted">Message</p>
        <p className="mt-1 whitespace-pre-wrap break-words rounded-lg bg-white p-3 text-sm ring-1 ring-line">
          {quote.message || "No message"}
        </p>
      </div>
      <a
        href={`mailto:${quote.email}?subject=${subject}`}
        className="inline-block rounded-lg bg-brand px-4 py-2 text-sm font-semibold text-white!"
      >
        Reply by email
      </a>
    </div>
  );
}
